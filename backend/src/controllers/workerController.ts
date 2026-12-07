import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';
import { getScopedBeneficiariesForUser } from './beneficiaryController.ts';

export interface PriorityFollowUpItem {
  id: string;
  priorityScore: number; // Higher = more urgent
  priorityLevel: 'urgent' | 'high' | 'medium';
  type: 'referral' | 'pregnancy_flag' | 'missed_anc' | 'child_growth';
  beneficiaryId: string;
  beneficiaryName: string;
  village: string;
  mandal: string;
  summary: string;
  dueOrLoggedDate: string;
  relatedRecordId: string;
}

export async function listMyRegisteredBeneficiaries(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const beneficiaries = await healthRepository.listBeneficiariesRegisteredBy(req.user.id);
    await healthRepository.recordAudit({
      actorId: req.user.id,
      action: 'WORKER_REGISTERED_BENEFICIARIES_READ',
      tableName: 'beneficiaries',
      recordId: null,
    });

    res.json({ beneficiaries, total: beneficiaries.length });
  } catch (error) {
    console.error('[api] GET /api/worker/beneficiaries failed', error);
    res.status(500).json({ error: 'Failed to load registered beneficiaries.' });
  }
}

export async function getPrioritisedFollowUps(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scopedBeneficiaries = await getScopedBeneficiariesForUser(req.user);
  const benIds = scopedBeneficiaries.map((b) => b.id);
  const benMap = new Map(scopedBeneficiaries.map((b) => [b.id, b]));

  const [pregnancies, childList, referrals] = await Promise.all([
    healthRepository.listPregnancies(benIds),
    healthRepository.listChildren(benIds),
    healthRepository.listReferrals(benIds),
  ]);

  const [visits, growth] = await Promise.all([
    healthRepository.listAncVisits(pregnancies.map((p) => p.id)),
    healthRepository.listGrowthRecords(childList.map((c) => c.id)),
  ]);

  const queue: PriorityFollowUpItem[] = [];
  const today = new Date().toISOString().slice(0, 10);

  // 1. Open or escalated referrals (highest priority)
  for (const r of referrals) {
    if (r.status === 'closed') continue;
    const ben = benMap.get(r.beneficiaryId);
    if (!ben) continue;
    queue.push({
      id: `ref-${r.id}`,
      priorityScore: r.status === 'escalated' ? 100 : 90,
      priorityLevel: 'urgent',
      type: 'referral',
      beneficiaryId: ben.id,
      beneficiaryName: ben.name,
      village: ben.village,
      mandal: ben.mandal,
      summary: `${r.status.toUpperCase()} referral: ${r.reason}`,
      dueOrLoggedDate: r.createdAt.slice(0, 10),
      relatedRecordId: r.id,
    });
  }

  // 2. Active pregnancy deterministic review flags
  for (const p of pregnancies) {
    if (p.status !== 'active' || !p.riskFlag) continue;
    const ben = benMap.get(p.beneficiaryId);
    if (!ben) continue;
    const isUrgent = Boolean(p.riskReason && /urgent|severe|elevated blood pressure/i.test(p.riskReason));
    queue.push({
      id: `preg-${p.id}`,
      priorityScore: isUrgent ? 95 : 80,
      priorityLevel: isUrgent ? 'urgent' : 'high',
      type: 'pregnancy_flag',
      beneficiaryId: ben.id,
      beneficiaryName: ben.name,
      village: ben.village,
      mandal: ben.mandal,
      summary: p.riskReason || 'Active antenatal review flag requires worker/ANM verification.',
      dueOrLoggedDate: p.edd,
      relatedRecordId: p.id,
    });
  }

  // 3. Missed or overdue ANC visits
  const pregMap = new Map(pregnancies.map((p) => [p.id, p]));
  for (const v of visits) {
    if (v.status === 'completed') continue;
    if (v.status === 'missed' || v.dueDate < today) {
      const preg = pregMap.get(v.pregnancyId);
      const ben = preg ? benMap.get(preg.beneficiaryId) : null;
      if (!ben) continue;
      queue.push({
        id: `anc-${v.id}`,
        priorityScore: 75,
        priorityLevel: 'high',
        type: 'missed_anc',
        beneficiaryId: ben.id,
        beneficiaryName: ben.name,
        village: ben.village,
        mandal: ben.mandal,
        summary: `Overdue antenatal visit (due ${v.dueDate}). Follow up to schedule check-up & IFA supply.`,
        dueOrLoggedDate: v.dueDate,
        relatedRecordId: v.pregnancyId,
      });
    }
  }

  // 4. Child growth alerts (latest measurement per child)
  for (const child of childList) {
    const childRecords = growth.filter((g) => g.childId === child.id);
    const latest = childRecords[childRecords.length - 1];
    if (!latest || latest.flag === 'normal') continue;
    const mother = benMap.get(child.motherId);
    if (!mother) continue;
    queue.push({
      id: `child-${latest.id}`,
      priorityScore:
        latest.flag === 'urgent_review' ? 92 : latest.flag === 'review_required' ? 78 : 55,
      priorityLevel:
        latest.flag === 'urgent_review'
          ? 'urgent'
          : latest.flag === 'review_required'
            ? 'high'
            : 'medium',
      type: 'child_growth',
      beneficiaryId: mother.id,
      beneficiaryName: `${child.name} (Guardian: ${mother.name})`,
      village: mother.village,
      mandal: mother.mandal,
      summary: `Growth alert (${latest.flag.replace('_', ' ')}): Weight ${latest.weightKg} kg, Height ${latest.heightCm} cm${latest.muacCm ? `, MUAC ${latest.muacCm} cm` : ''}.`,
      dueOrLoggedDate: latest.measuredOn,
      relatedRecordId: child.id,
    });
  }

  queue.sort((a, b) => b.priorityScore - a.priorityScore);

  res.json({
    totalItems: queue.length,
    urgentCount: queue.filter((i) => i.priorityLevel === 'urgent').length,
    highCount: queue.filter((i) => i.priorityLevel === 'high').length,
    followUps: queue,
  });
}
