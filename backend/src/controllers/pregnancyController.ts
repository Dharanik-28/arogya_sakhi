import { Response } from 'express';
import { AuthenticatedRequest, requireAreaAccess } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';
import { calculateEddFromLmp, evaluateAncRisk } from '../services/riskEngine.ts';
import { getScopedBeneficiariesForUser } from './beneficiaryController.ts';

export async function listPregnancies(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scopedBeneficiaries = await getScopedBeneficiariesForUser(req.user);
  const benMap = new Map(scopedBeneficiaries.map((b) => [b.id, b]));
  const pregnancies = await healthRepository.listPregnancies(scopedBeneficiaries.map((b) => b.id));
  const visits = await healthRepository.listAncVisits(pregnancies.map((p) => p.id));

  const enriched = pregnancies.map((p) => {
    const ben = benMap.get(p.beneficiaryId);
    const pVisits = visits.filter((v) => v.pregnancyId === p.id);
    return {
      ...p,
      beneficiaryName:
        req.user?.role === 'admin'
          ? ben?.beneficiaryCode ?? 'Beneficiary'
          : ben?.name ?? 'Unknown',
      beneficiaryCode: ben?.beneficiaryCode,
      village: ben?.village ?? '',
      mandal: ben?.mandal ?? '',
      visits: pVisits,
    };
  });

  res.json({ pregnancies: enriched });
}

export async function createPregnancy(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { beneficiaryId, lmpDate, edd, gravida } = req.body;
  const beneficiary = await healthRepository.findBeneficiaryById(beneficiaryId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary not found.' });
    return;
  }

  const canAccess =
    (req.user.role === 'beneficiary' && beneficiary.profileId === req.user.id) ||
    (req.user.role === 'field_worker' &&
      (beneficiary.assignedWorkerId === req.user.id ||
        requireAreaAccess(beneficiary.areaCode, req.user))) ||
    (req.user.role === 'supervisor' && requireAreaAccess(beneficiary.areaCode, req.user));

  if (!canAccess) {
    res.status(403).json({ error: 'Forbidden: cannot create pregnancy record for this beneficiary.' });
    return;
  }

  const computedEdd = edd || calculateEddFromLmp(lmpDate);
  const pregnancy = await healthRepository.createPregnancy({
    beneficiaryId,
    lmpDate,
    edd: computedEdd,
    gravida: gravida || 1,
  });

  // Automatically schedule 4 standard antenatal visit reminders (weeks 12, 20, 28, 36 from LMP)
  const scheduleOffsets = [84, 140, 196, 252];
  const lmpBase = new Date(`${lmpDate}T00:00:00Z`);
  for (const days of scheduleOffsets) {
    const due = new Date(lmpBase);
    due.setUTCDate(due.getUTCDate() + days);
    await healthRepository.createAncVisit({
      pregnancyId: pregnancy.id,
      dueDate: due.toISOString().slice(0, 10),
      visitDate: null,
      status: 'scheduled',
      hbValue: null,
      bpSystolic: null,
      bpDiastolic: null,
      weightKg: null,
      ifaGiven: false,
      recordedBy: req.user.id,
    });
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'PREGNANCY_RECORD_CREATED',
    tableName: 'pregnancies',
    recordId: pregnancy.id,
  });

  res.status(201).json({ pregnancy });
}

export async function listAncVisits(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scopedBeneficiaries = await getScopedBeneficiariesForUser(req.user);
  const pregnancies = await healthRepository.listPregnancies(scopedBeneficiaries.map((b) => b.id));
  const visits = await healthRepository.listAncVisits(pregnancies.map((p) => p.id));

  res.json({ ancVisits: visits });
}

export async function createAncVisit(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const {
    pregnancyId,
    dueDate,
    visitDate,
    status,
    hbValue,
    bpSystolic,
    bpDiastolic,
    weightKg,
    ifaGiven,
  } = req.body;

  const pregnancy = await healthRepository.findPregnancyById(pregnancyId);
  if (!pregnancy) {
    res.status(404).json({ error: 'Pregnancy record not found.' });
    return;
  }

  const beneficiary = await healthRepository.findBeneficiaryById(pregnancy.beneficiaryId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary not found.' });
    return;
  }

  const canRecord =
    (req.user.role === 'field_worker' &&
      (beneficiary.assignedWorkerId === req.user.id ||
        requireAreaAccess(beneficiary.areaCode, req.user))) ||
    (req.user.role === 'supervisor' && requireAreaAccess(beneficiary.areaCode, req.user));

  if (!canRecord) {
    res.status(403).json({ error: 'Only authorised field workers or supervisors in this area can record ANC visits.' });
    return;
  }

  const visit = await healthRepository.createAncVisit({
    pregnancyId,
    dueDate,
    visitDate: status === 'completed' ? visitDate || new Date().toISOString().slice(0, 10) : null,
    status,
    hbValue: hbValue ?? null,
    bpSystolic: bpSystolic ?? null,
    bpDiastolic: bpDiastolic ?? null,
    weightKg: weightKg ?? null,
    ifaGiven: Boolean(ifaGiven),
    recordedBy: req.user.id,
  });

  // Deterministic rule-based risk evaluation for human review
  const risk = evaluateAncRisk({
    status: visit.status,
    dueDate: visit.dueDate,
    visitDate: visit.visitDate,
    hbValue: visit.hbValue,
    bpSystolic: visit.bpSystolic,
    bpDiastolic: visit.bpDiastolic,
  });

  if (risk.riskFlag) {
    const reasonText = `Configurable review flag (${risk.severity}): ${risk.reasons.join(' ')} Route for ANM/doctor human review.`;
    await healthRepository.updatePregnancyRiskFlag(pregnancy.id, true, reasonText);
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: risk.riskFlag ? 'ANC_VISIT_RECORDED_RISK_FLAGGED' : 'ANC_VISIT_RECORDED',
    tableName: 'anc_visits',
    recordId: visit.id,
  });

  res.status(201).json({ ancVisit: visit, riskEvaluation: risk });
}

export async function reviewPregnancyFlag(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const pregnancy = await healthRepository.findPregnancyById(req.params.id);
  if (!pregnancy) {
    res.status(404).json({ error: 'Pregnancy record not found.' });
    return;
  }

  const beneficiary = await healthRepository.findBeneficiaryById(pregnancy.beneficiaryId);
  if (
    !beneficiary ||
    (req.user.role !== 'admin' && !requireAreaAccess(beneficiary.areaCode, req.user))
  ) {
    res.status(403).json({ error: 'Forbidden: outside your permitted area.' });
    return;
  }

  const updated = await healthRepository.updatePregnancyRiskFlag(
    pregnancy.id,
    req.body.riskFlag,
    req.body.riskFlag ? req.body.riskReason || pregnancy.riskReason : null
  );

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: req.body.riskFlag ? 'PREGNANCY_RISK_FLAG_UPDATED' : 'PREGNANCY_RISK_FLAG_REVIEWED_CLOSED',
    tableName: 'pregnancies',
    recordId: pregnancy.id,
  });

  res.json({ pregnancy: updated });
}
