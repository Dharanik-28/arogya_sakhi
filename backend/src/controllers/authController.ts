import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import {
  AuthenticatedRequest,
  revokeAccessToken,
  signAccessToken,
} from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';

function sanitizeProfile(profile: {
  id: string;
  fullName: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  workerType: string | null;
  areaCode: string | null;
  language: 'te' | 'en';
  status: string;
  createdAt: string;
}) {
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

export async function register(req: Request, res: Response): Promise<void> {
  const {
    fullName,
    email,
    phone,
    password,
    role,
    areaCode,
    language,
    dob,
    category,
    village,
    mandal,
    habitationType,
    consentPurpose,
  } = req.body;

  if (email) {
    const existingEmail = await healthRepository.findProfileByIdentifier(email);
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
  }
  if (phone) {
    const existingPhone = await healthRepository.findProfileByIdentifier(phone);
    if (existingPhone) {
      res.status(409).json({ error: 'An account with this phone number already exists.' });
      return;
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const assignedWorker =
    role === 'beneficiary'
      ? await healthRepository.findDefaultWorkerForArea(areaCode || 'AP-ASR-01')
      : null;

  const created = await healthRepository.createProfileWithOptionalBeneficiary({
    fullName,
    email: email || null,
    phone: phone || null,
    passwordHash,
    role,
    workerType: null,
    areaCode: areaCode || 'AP-ASR-01',
    language: language || 'te',
    beneficiary:
      role === 'beneficiary'
        ? {
            dob: dob || '1999-01-01',
            category: category || 'woman',
            village: village || 'Demo Village',
            mandal: mandal || 'Paderu',
            habitationType: habitationType || 'rural',
            consentPurpose:
              consentPurpose ||
              'Health guidance, visit reminders, nutrition awareness, and authorised worker follow-up',
            assignedWorkerId: assignedWorker?.id ?? null,
          }
        : undefined,
  });

  const token = signAccessToken(created.profile);

  res.status(201).json({
    token,
    user: sanitizeProfile(created.profile),
    beneficiary: created.beneficiary ?? null,
    consent: created.consent ?? null,
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { identifier, password } = req.body;
  const profile = await healthRepository.findProfileByIdentifier(identifier);

  if (!profile) {
    res.status(401).json({ error: 'Invalid credentials. Please check your email/phone and password.' });
    return;
  }

  if (profile.status !== 'active') {
    res.status(403).json({ error: 'This account has been deactivated. Contact your administrator.' });
    return;
  }

  const valid = await bcrypt.compare(password, profile.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials. Please check your email/phone and password.' });
    return;
  }

  const token = signAccessToken(profile);
  const beneficiary =
    profile.role === 'beneficiary'
      ? await healthRepository.findBeneficiaryByProfileId(profile.id)
      : null;

  await healthRepository.recordAudit({
    actorId: profile.id,
    action: 'USER_LOGIN',
    tableName: 'profiles',
    recordId: profile.id,
  });

  res.json({
    token,
    user: sanitizeProfile(profile),
    beneficiary,
  });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }

  const profile = await healthRepository.findProfileById(req.user.id);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const beneficiary =
    profile.role === 'beneficiary'
      ? await healthRepository.findBeneficiaryByProfileId(profile.id)
      : null;
  const consents = beneficiary
    ? await healthRepository.listConsentsForBeneficiary(beneficiary.id)
    : [];

  res.json({
    user: sanitizeProfile(profile),
    beneficiary,
    consents,
  });
}

export async function logout(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (req.token) {
    revokeAccessToken(req.token);
  }
  if (req.user) {
    await healthRepository.recordAudit({
      actorId: req.user.id,
      action: 'USER_LOGOUT',
      tableName: 'profiles',
      recordId: req.user.id,
    });
  }
  res.json({ message: 'Signed out successfully.' });
}
