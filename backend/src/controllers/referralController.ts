import { Response } from 'express';
import { AuthenticatedRequest, requireAreaAccess } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';
import { getScopedBeneficiariesForUser } from './beneficiaryController.ts';

export async function listReferrals(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scopedBeneficiaries = await getScopedBeneficiariesForUser(req.user);
  const benMap = new Map(scopedBeneficiaries.map((b) => [b.id, b]));
  const profiles = await healthRepository.listProfiles();
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const referralList = await healthRepository.listReferrals(scopedBeneficiaries.map((b) => b.id));

  const enriched = referralList.map((r) => {
    const ben = benMap.get(r.beneficiaryId);
    const assignee = r.assignedTo ? profileMap.get(r.assignedTo) : null;
    return {
      ...r,
      beneficiaryName:
        req.user?.role === 'admin'
          ? ben?.beneficiaryCode ?? 'Beneficiary'
          : ben?.name ?? 'Beneficiary',
      village: ben?.village ?? '',
      assignedToName: assignee ? `${assignee.fullName} (${assignee.workerType || assignee.role})` : 'Unassigned',
    };
  });

  res.json({ referrals: enriched });
}

export async function createReferral(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { beneficiaryId, source, reason } = req.body;
  let targetBeneficiaryId = beneficiaryId;

  if (req.user.role === 'beneficiary') {
    const own = await healthRepository.findBeneficiaryByProfileId(req.user.id);
    if (!own) {
      res.status(404).json({ error: 'No linked beneficiary profile found for this account.' });
      return;
    }
    targetBeneficiaryId = own.id;
  }

  if (!targetBeneficiaryId) {
    res.status(400).json({ error: 'beneficiaryId is required when creating a referral.' });
    return;
  }

  const beneficiary = await healthRepository.findBeneficiaryById(targetBeneficiaryId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary not found.' });
    return;
  }

  if (
    req.user.role !== 'beneficiary' &&
    req.user.role !== 'admin' &&
    !requireAreaAccess(beneficiary.areaCode, req.user)
  ) {
    res.status(403).json({ error: 'Forbidden: beneficiary is outside your permitted area.' });
    return;
  }

  const assignedWorkerId =
    beneficiary.assignedWorkerId ||
    (await healthRepository.findDefaultWorkerForArea(beneficiary.areaCode))?.id ||
    null;

  const referral = await healthRepository.createReferral({
    beneficiaryId: beneficiary.id,
    source: source || 'emergency_page',
    reason,
    assignedTo: assignedWorkerId,
  });

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'REFERRAL_CREATED',
    tableName: 'referrals',
    recordId: referral.id,
  });

  res.status(201).json({ referral });
}

export async function updateReferralStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const referral = await healthRepository.findReferralById(req.params.id);
  if (!referral) {
    res.status(404).json({ error: 'Referral not found.' });
    return;
  }

  const beneficiary = await healthRepository.findBeneficiaryById(referral.beneficiaryId);
  if (
    !beneficiary ||
    (req.user.role !== 'admin' && !requireAreaAccess(beneficiary.areaCode, req.user))
  ) {
    res.status(403).json({ error: 'Forbidden: outside your permitted area.' });
    return;
  }

  const updated = await healthRepository.updateReferral(referral.id, {
    status: req.body.status,
    assignedTo: req.body.assignedTo,
  });

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: `REFERRAL_STATUS_${req.body.status.toUpperCase()}`,
    tableName: 'referrals',
    recordId: referral.id,
  });

  res.json({ referral: updated });
}
