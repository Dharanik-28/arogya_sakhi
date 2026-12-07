import { Response } from 'express';
import { AuthenticatedRequest, requireAreaAccess } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';
import { evaluateChildGrowthFlag } from '../services/riskEngine.ts';
import { getScopedBeneficiariesForUser } from './beneficiaryController.ts';

export async function listChildren(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scopedBeneficiaries = await getScopedBeneficiariesForUser(req.user);
  const benMap = new Map(scopedBeneficiaries.map((b) => [b.id, b]));
  const childList = await healthRepository.listChildren(scopedBeneficiaries.map((b) => b.id));
  const records = await healthRepository.listGrowthRecords(childList.map((c) => c.id));

  const enriched = childList.map((child) => {
    const mother = benMap.get(child.motherId);
    const childGrowth = records.filter((g) => g.childId === child.id);
    const latest = childGrowth[childGrowth.length - 1] ?? null;
    return {
      ...child,
      motherName:
        req.user?.role === 'admin'
          ? mother?.beneficiaryCode ?? 'Guardian'
          : mother?.name ?? 'Guardian',
      village: mother?.village ?? '',
      latestGrowth: latest,
      growthRecords: childGrowth,
    };
  });

  res.json({ children: enriched });
}

export async function createChild(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { motherId, name, dob, sex, anganwadiCentre } = req.body;
  const mother = await healthRepository.findBeneficiaryById(motherId);
  if (!mother) {
    res.status(404).json({ error: 'Parent/mother beneficiary record not found.' });
    return;
  }

  const allowed =
    (req.user.role === 'beneficiary' && mother.profileId === req.user.id) ||
    (req.user.role === 'field_worker' &&
      (mother.assignedWorkerId === req.user.id || requireAreaAccess(mother.areaCode, req.user))) ||
    (req.user.role === 'supervisor' && requireAreaAccess(mother.areaCode, req.user));

  if (!allowed) {
    res.status(403).json({ error: 'Forbidden: cannot add child under this beneficiary.' });
    return;
  }

  const child = await healthRepository.createChild({
    motherId,
    name,
    dob,
    sex,
    anganwadiCentre,
  });

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'CHILD_RECORD_CREATED',
    tableName: 'children',
    recordId: child.id,
  });

  res.status(201).json({ child });
}

export async function listGrowthRecords(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scopedBeneficiaries = await getScopedBeneficiariesForUser(req.user);
  const childList = await healthRepository.listChildren(scopedBeneficiaries.map((b) => b.id));
  const records = await healthRepository.listGrowthRecords(childList.map((c) => c.id));

  res.json({ growthRecords: records });
}

export async function createGrowthRecord(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { childId, measuredOn, weightKg, heightCm, muacCm } = req.body;
  const child = await healthRepository.findChildById(childId);
  if (!child) {
    res.status(404).json({ error: 'Child record not found.' });
    return;
  }

  const mother = await healthRepository.findBeneficiaryById(child.motherId);
  if (!mother) {
    res.status(404).json({ error: 'Guardian record not found.' });
    return;
  }

  const allowed =
    (req.user.role === 'field_worker' &&
      (mother.assignedWorkerId === req.user.id || requireAreaAccess(mother.areaCode, req.user))) ||
    (req.user.role === 'supervisor' && requireAreaAccess(mother.areaCode, req.user));

  if (!allowed) {
    res.status(403).json({ error: 'Only authorised field workers or supervisors can log child measurements.' });
    return;
  }

  const previousRecords = await healthRepository.listGrowthRecords([child.id]);
  const lastRecord = previousRecords[previousRecords.length - 1];
  const flag = evaluateChildGrowthFlag(
    { weightKg, heightCm, muacCm: muacCm ?? null },
    lastRecord ? lastRecord.weightKg : null
  );

  const growthRecord = await healthRepository.createGrowthRecord({
    childId,
    measuredOn,
    weightKg,
    heightCm,
    muacCm: muacCm ?? null,
    flag,
    recordedBy: req.user.id,
  });

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: flag === 'normal' ? 'GROWTH_RECORD_LOGGED' : 'GROWTH_RECORD_LOGGED_REVIEW_FLAG',
    tableName: 'growth_records',
    recordId: growthRecord.id,
  });

  res.status(201).json({ growthRecord });
}
