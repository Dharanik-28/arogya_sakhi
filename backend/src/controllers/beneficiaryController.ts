import { Response } from 'express';
import { AuthenticatedRequest, requireAreaAccess } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';
import { BeneficiaryRecord } from '../services/demoStore.ts';

export async function getScopedBeneficiariesForUser(
  user: NonNullable<AuthenticatedRequest['user']>
): Promise<BeneficiaryRecord[]> {
  const all = await healthRepository.listBeneficiaries();

  if (user.role === 'beneficiary') {
    return all.filter((b) => b.profileId === user.id);
  }

  if (user.role === 'field_worker') {
    return all.filter(
      (b) => b.assignedWorkerId === user.id || requireAreaAccess(b.areaCode, user)
    );
  }

  if (user.role === 'supervisor') {
    return all.filter((b) => requireAreaAccess(b.areaCode, user));
  }

  // Admin receives area-scoped/anonymized oversight by default; individual listing only when explicitly queried
  return all;
}

export async function listBeneficiaries(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scoped = await getScopedBeneficiariesForUser(req.user);

  // Per Section 11 & 16: Admin views default to aggregated/anonymised data rather than exposing raw beneficiary PII
  if (req.user.role === 'admin') {
    res.json({
      anonymised: true,
      total: scoped.length,
      beneficiaries: scoped.map((b) => ({
        id: b.id,
        beneficiaryCode: b.beneficiaryCode,
        category: b.category,
        mandal: b.mandal,
        habitationType: b.habitationType,
        areaCode: b.areaCode,
        createdAt: b.createdAt,
      })),
    });
    return;
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'BENEFICIARY_LIST_READ',
    tableName: 'beneficiaries',
    recordId: null,
  });

  res.json({ beneficiaries: scoped });
}

export async function listSupervisorRegistrations(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.user.areaCode) {
    res.status(403).json({ error: 'A permitted area is required to view registration statuses.' });
    return;
  }

  const beneficiaries = await healthRepository.listBeneficiariesForArea(req.user.areaCode);
  const counts = {
    total: beneficiaries.length,
    pending: beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'pending').length,
    verified: beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'verified').length,
    rejected: beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'rejected').length,
    legacyUnknown: beneficiaries.filter((beneficiary) => beneficiary.registrationStatus === 'legacy_unknown').length,
  };

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'BENEFICIARY_REGISTRATION_STATUS_LIST_READ',
    tableName: 'beneficiaries',
    recordId: null,
  });

  res.json({ counts, beneficiaries });
}

export async function listWorkerLocations(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.user.areaCode) {
    res.status(403).json({ error: 'A permitted area is required to view location options.' });
    return;
  }

  const locations = await healthRepository.listBeneficiaryLocationsForArea(req.user.areaCode);
  const grouped = new Map<string, Set<string>>();
  for (const { mandal, village } of locations) {
    const villages = grouped.get(mandal) ?? new Set<string>();
    villages.add(village);
    grouped.set(mandal, villages);
  }

  res.json({
    locations: [...grouped.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mandal, villages]) => ({
        mandal,
        villages: [...villages].sort((a, b) => a.localeCompare(b)),
      })),
  });
}

export async function updateBeneficiaryRegistrationStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const beneficiary = await healthRepository.findBeneficiaryById(req.params.id);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary record not found.' });
    return;
  }
  if (!requireAreaAccess(beneficiary.areaCode, req.user)) {
    res.status(403).json({ error: 'Forbidden: this beneficiary is outside your authorised area.' });
    return;
  }

  const updated = await healthRepository.updateBeneficiaryRegistrationStatus(
    beneficiary.id,
    req.body.status,
    req.user.id
  );
  if (!updated) {
    res.status(404).json({ error: 'Beneficiary record not found.' });
    return;
  }

  res.json({ beneficiary: updated });
}

export async function getBeneficiaryById(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const beneficiary = await healthRepository.findBeneficiaryById(req.params.id);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary record not found.' });
    return;
  }

  const allowed =
    (req.user.role === 'beneficiary' && beneficiary.profileId === req.user.id) ||
    (req.user.role === 'field_worker' &&
      (beneficiary.assignedWorkerId === req.user.id ||
        requireAreaAccess(beneficiary.areaCode, req.user))) ||
    (req.user.role === 'supervisor' && requireAreaAccess(beneficiary.areaCode, req.user));

  if (!allowed) {
    res.status(403).json({ error: 'Forbidden: you are not authorised to view this beneficiary record.' });
    return;
  }

  const [consents, pregnancies, children, referrals] = await Promise.all([
    healthRepository.listConsentsForBeneficiary(beneficiary.id),
    healthRepository.listPregnancies([beneficiary.id]),
    healthRepository.listChildren([beneficiary.id]),
    healthRepository.listReferrals([beneficiary.id]),
  ]);

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'BENEFICIARY_RECORD_READ',
    tableName: 'beneficiaries',
    recordId: beneficiary.id,
  });

  res.json({ beneficiary, consents, pregnancies, children, referrals });
}

export async function createBeneficiary(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const {
    name,
    dob,
    category,
    village,
    mandal,
    habitationType,
    areaCode,
    phone,
    consentGivenBy,
    consentPurpose,
    consentLanguage,
  } = req.body;

  await healthRepository.requirePostgresAvailable();

  const effectiveAreaCode =
    req.user.role === 'field_worker' || req.user.role === 'supervisor'
      ? req.user.areaCode
      : areaCode || 'AP-ASR-01';
  if (!effectiveAreaCode) {
    res.status(403).json({ error: 'Your account must be assigned to an area before registering beneficiaries.' });
    return;
  }

  const assignedWorkerId =
    req.user.role === 'field_worker'
      ? req.user.id
      : (await healthRepository.findDefaultWorkerForArea(effectiveAreaCode))?.id ?? null;

  const created = await healthRepository.createBeneficiaryWithConsent({
    registeredBy: req.user.id,
    assignedWorkerId,
    name,
    dob,
    category,
    village,
    mandal,
    habitationType,
    areaCode: effectiveAreaCode,
    phone: phone || null,
    consentGivenBy,
    consentPurpose,
    consentLanguage: consentLanguage || 'te',
  });

  res.status(201).json(created);
}

export async function withdrawConsent(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const existing = await healthRepository.findConsentById(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Consent record not found.' });
    return;
  }

  const beneficiary = await healthRepository.findBeneficiaryById(existing.beneficiaryId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Associated beneficiary not found.' });
    return;
  }

  const allowed =
    (req.user.role === 'beneficiary' && beneficiary.profileId === req.user.id) ||
    (req.user.role === 'field_worker' &&
      (beneficiary.assignedWorkerId === req.user.id ||
        requireAreaAccess(beneficiary.areaCode, req.user))) ||
    (req.user.role === 'supervisor' && requireAreaAccess(beneficiary.areaCode, req.user)) ||
    req.user.role === 'admin';

  if (!allowed) {
    res.status(403).json({ error: 'Forbidden: you are not authorised to modify this consent record.' });
    return;
  }

  const updated = await healthRepository.withdrawConsent(req.params.id);
  if (!updated) {
    res.status(404).json({ error: 'Consent record not found.' });
    return;
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'CONSENT_WITHDRAWN',
    tableName: 'consents',
    recordId: updated.id,
  });

  res.json({ consent: updated });
}
