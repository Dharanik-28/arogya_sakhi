import bcrypt from 'bcryptjs';
import { Response } from 'express';
import { AuthenticatedRequest, requireAreaAccess } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';

export async function getAdminSummary(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const [allProfiles, allBeneficiaries, allPregnancies, allAncVisits, allChildren, allGrowth, allReferrals, allSchemes] =
    await Promise.all([
      healthRepository.listProfiles(),
      healthRepository.listBeneficiaries(),
      healthRepository.listPregnancies(),
      healthRepository.listAncVisits(),
      healthRepository.listChildren(),
      healthRepository.listGrowthRecords(),
      healthRepository.listReferrals(),
      healthRepository.listSchemes(),
    ]);

  // Supervisors see only their permitted area; Admins see aggregated system-wide totals (no PII)
  const scopedBeneficiaries =
    req.user.role === 'supervisor'
      ? allBeneficiaries.filter((b) => requireAreaAccess(b.areaCode, req.user))
      : allBeneficiaries;
  const scopedBenIds = new Set(scopedBeneficiaries.map((b) => b.id));

  const scopedPregnancies = allPregnancies.filter((p) => scopedBenIds.has(p.beneficiaryId));
  const scopedPregIds = new Set(scopedPregnancies.map((p) => p.id));
  const scopedVisits = allAncVisits.filter((v) => scopedPregIds.has(v.pregnancyId));
  const scopedChildren = allChildren.filter((c) => scopedBenIds.has(c.motherId));
  const scopedChildIds = new Set(scopedChildren.map((c) => c.id));
  const scopedGrowth = allGrowth.filter((g) => scopedChildIds.has(g.childId));
  const scopedReferrals = allReferrals.filter((r) => scopedBenIds.has(r.beneficiaryId));

  const today = new Date().toISOString().slice(0, 10);
  const overdueAncCount = scopedVisits.filter(
    (v) => v.status === 'missed' || (v.status === 'scheduled' && v.dueDate < today)
  ).length;
  const activeRiskFlags = scopedPregnancies.filter((p) => p.status === 'active' && p.riskFlag).length;
  const childGrowthAlerts = scopedChildren.filter((c) => {
    const records = scopedGrowth.filter((g) => g.childId === c.id);
    const latest = records[records.length - 1];
    return latest && (latest.flag === 'review_required' || latest.flag === 'urgent_review');
  }).length;
  const openReferrals = scopedReferrals.filter((r) => r.status !== 'closed').length;

  // Anonymised breakdown by beneficiary category and mandal
  const categoryCounts: Record<string, number> = {};
  const mandalCounts: Record<string, number> = {};
  for (const ben of scopedBeneficiaries) {
    categoryCounts[ben.category] = (categoryCounts[ben.category] || 0) + 1;
    mandalCounts[ben.mandal] = (mandalCounts[ben.mandal] || 0) + 1;
  }

  res.json({
    scope: req.user.role === 'supervisor' ? req.user.areaCode : 'ALL_AREAS_AGGREGATED',
    privacyNotice: 'Aggregated and anonymised counts only. Individual beneficiary identifiers are omitted by default.',
    counts: {
      totalBeneficiaries: scopedBeneficiaries.length,
      activePregnancies: scopedPregnancies.filter((p) => p.status === 'active').length,
      overdueAncVisits: overdueAncCount,
      activePregnancyRiskFlags: activeRiskFlags,
      trackedChildren: scopedChildren.length,
      childGrowthAlerts,
      openReferrals,
      verifiedSchemes: allSchemes.length,
      activeFieldWorkers: allProfiles.filter(
        (p) =>
          p.role === 'field_worker' &&
          p.status === 'active' &&
          (req.user?.role !== 'supervisor' || requireAreaAccess(p.areaCode, req.user))
      ).length,
    },
    categoryBreakdown: Object.entries(categoryCounts).map(([category, count]) => ({
      category,
      count,
    })),
    mandalBreakdown: Object.entries(mandalCounts).map(([mandal, count]) => ({
      mandal,
      count,
    })),
  });
}

export async function listUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  let users = await healthRepository.listProfiles();

  if (q) {
    users = users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.areaCode && u.areaCode.toLowerCase().includes(q)) ||
        u.role.toLowerCase().includes(q)
    );
  }

  res.json({
    users: users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      email: u.email,
      phone: u.phone,
      role: u.role,
      workerType: u.workerType,
      areaCode: u.areaCode,
      language: u.language,
      status: u.status,
      createdAt: u.createdAt,
    })),
  });
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  );
}

async function loginIdentifierInUse(username: string, phone: string, email?: string): Promise<boolean> {
  const identifiers = [username, phone, ...(email ? [email] : [])];
  const matches = await Promise.all(
    identifiers.map((identifier) => healthRepository.findProfileByIdentifier(identifier))
  );
  return matches.some(Boolean);
}

function toManagedUser(profile: Awaited<ReturnType<typeof healthRepository.createManagedProfile>>) {
  return {
    id: profile.id,
    fullName: profile.fullName,
    username: profile.username,
    email: profile.email,
    phone: profile.phone,
    role: profile.role,
    workerType: profile.workerType,
    areaCode: profile.areaCode,
    language: profile.language,
    status: profile.status,
    createdAt: profile.createdAt,
  };
}

export async function createSupervisor(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  if (await loginIdentifierInUse(req.body.username, req.body.phone, req.body.email)) {
    res.status(409).json({ error: 'Username, email, or phone number is already in use.' });
    return;
  }

  try {
    const profile = await healthRepository.createManagedProfile({
      fullName: req.body.fullName,
      username: req.body.username,
      email: req.body.email ? req.body.email.toLowerCase() : null,
      phone: req.body.phone,
      passwordHash: await bcrypt.hash(req.body.password, 12),
      role: 'supervisor',
      workerType: null,
      areaCode: req.body.areaCode,
      supervisorId: null,
      language: req.user.language,
      actorId: req.user.id,
    });
    res.status(201).json({ message: 'Supervisor account created successfully.', user: toManagedUser(profile) });
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: 'Username, email, or phone number is already in use.' });
      return;
    }
    throw error;
  }
}

export async function listSupervisorWorkers(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.user.areaCode) {
    res.status(403).json({ error: 'A permitted area is required to manage a worker team.' });
    return;
  }
  const users = await healthRepository.listWorkersForSupervisor(req.user.id, req.user.areaCode);
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const filtered = q
    ? users.filter(
        (worker) =>
          worker.fullName.toLowerCase().includes(q) ||
          worker.username?.toLowerCase().includes(q) ||
          worker.email?.toLowerCase().includes(q) ||
          worker.phone?.includes(q) ||
          worker.workerType?.toLowerCase().includes(q)
      )
    : users;
  res.json({ users: filtered.map(toManagedUser) });
}

export async function createHealthWorker(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.user.areaCode) {
    res.status(403).json({ error: 'A permitted area is required before creating a worker account.' });
    return;
  }

  if (await loginIdentifierInUse(req.body.username, req.body.phone, req.body.email)) {
    res.status(409).json({ error: 'Username, email, or phone number is already in use.' });
    return;
  }

  try {
    const profile = await healthRepository.createManagedProfile({
      fullName: req.body.fullName,
      username: req.body.username,
      email: req.body.email ? req.body.email.toLowerCase() : null,
      phone: req.body.phone,
      passwordHash: await bcrypt.hash(req.body.password, 12),
      role: 'field_worker',
      workerType: req.body.workerType,
      areaCode: req.user.areaCode,
      supervisorId: req.user.id,
      language: req.user.language,
      actorId: req.user.id,
    });
    res.status(201).json({ message: 'Health Worker account created successfully.', user: toManagedUser(profile) });
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: 'Username, email, or phone number is already in use.' });
      return;
    }
    throw error;
  }
}

export async function updateSupervisorWorkerStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.user.areaCode) {
    res.status(403).json({ error: 'A permitted area is required to manage a worker team.' });
    return;
  }

  const updated = await healthRepository.updateManagedWorkerStatus(
    req.params.id,
    req.user.id,
    req.user.areaCode,
    req.body.status
  );
  if (!updated) {
    res.status(404).json({ error: 'Assigned Health Worker not found.' });
    return;
  }
  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: `FIELD_WORKER_STATUS_${req.body.status.toUpperCase()}`,
    tableName: 'profiles',
    recordId: updated.id,
  });
  res.json({ user: toManagedUser(updated) });
}

export async function updateUserStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  if (req.params.id === req.user.id && req.body.status === 'inactive') {
    res.status(400).json({ error: 'Administrators cannot deactivate their own active session account.' });
    return;
  }

  const updated = await healthRepository.updateProfileStatus(req.params.id, req.body.status);
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: `USER_STATUS_${req.body.status.toUpperCase()}`,
    tableName: 'profiles',
    recordId: updated.id,
  });

  res.json({
    user: {
      id: updated.id,
      fullName: updated.fullName,
      username: updated.username,
      role: updated.role,
      workerType: updated.workerType,
      areaCode: updated.areaCode,
      status: updated.status,
    },
  });
}

export async function updateUserRole(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const updated = await healthRepository.updateProfileRole(req.params.id, {
    role: req.body.role,
    workerType: req.body.role === 'field_worker' ? req.body.workerType || 'ASHA' : null,
    areaCode: req.body.areaCode ?? null,
  });

  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: `USER_ROLE_UPDATED_${req.body.role.toUpperCase()}`,
    tableName: 'profiles',
    recordId: updated.id,
  });

  res.json({
    user: {
      id: updated.id,
      fullName: updated.fullName,
      username: updated.username,
      role: updated.role,
      workerType: updated.workerType,
      areaCode: updated.areaCode,
      status: updated.status,
    },
  });
}

export async function listAuditLogs(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const [logs, profiles] = await Promise.all([
    healthRepository.listAuditLogs(100),
    healthRepository.listProfiles(),
  ]);

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const scopedLogs = logs;
  const beneficiaryIds = scopedLogs
    .filter((log) => log.tableName === 'beneficiaries' && log.recordId)
    .map((log) => log.recordId!);
  const consentIds = scopedLogs
    .filter((log) => log.tableName === 'consents' && log.recordId)
    .map((log) => log.recordId!);
  const [beneficiaryCodes, consentCodes] = await Promise.all([
    healthRepository.listBeneficiaryCodesByIds(beneficiaryIds),
    healthRepository.listConsentCodesByIds(consentIds),
  ]);
  const recordCodeMap = new Map<string, string>([
    ...beneficiaryCodes.map(({ id, code }) => [id, code] as const),
    ...consentCodes.map(({ id, code }) => [id, code] as const),
  ]);

  res.json({
    auditLogs: scopedLogs.map((l) => {
      const actor = profileMap.get(l.actorId);
      return {
        ...l,
        recordCode: l.recordId ? recordCodeMap.get(l.recordId) ?? null : null,
        actorName: actor?.fullName ?? 'Unknown User',
        actorRole: actor?.role ?? 'unknown',
      };
    }),
  });
}
