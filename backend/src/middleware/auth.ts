import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { healthRepository } from '../repositories/healthRepository.ts';
import { ProfileRecord } from '../services/demoStore.ts';

export type AppRole = ProfileRecord['role'];

export interface AuthTokenPayload {
  sub: string;
  role: AppRole;
  areaCode: string | null;
  workerType: ProfileRecord['workerType'];
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string | null;
    role: AppRole;
    workerType: ProfileRecord['workerType'];
    areaCode: string | null;
    language: 'te' | 'en';
    status: 'active' | 'inactive';
  };
  token?: string;
}

const revokedTokens = new Set<string>();

export function signAccessToken(profile: ProfileRecord): string {
  const payload: AuthTokenPayload = {
    sub: profile.id,
    role: profile.role,
    areaCode: profile.areaCode,
    workerType: profile.workerType,
  };
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    issuer: 'arogya-sakhi-api',
    audience: 'arogya-sakhi-client',
  });
}

export function revokeAccessToken(token: string): void {
  revokedTokens.add(token);
}

export async function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token || revokedTokens.has(token)) {
    res.status(401).json({ error: 'Session expired or logged out. Please sign in again.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      issuer: 'arogya-sakhi-api',
      audience: 'arogya-sakhi-client',
    }) as AuthTokenPayload;

    const profile = await healthRepository.findProfileById(decoded.sub);
    if (!profile || profile.status !== 'active') {
      res.status(403).json({ error: 'Account is inactive or no longer authorised.' });
      return;
    }

    req.user = {
      id: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      role: profile.role,
      workerType: profile.workerType,
      areaCode: profile.areaCode,
      language: profile.language,
      status: profile.status,
    };
    req.token = token;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function requireRole(...allowedRoles: AppRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden: your role does not have access to this resource.' });
      return;
    }
    next();
  };
}

/**
 * Area-based scope check middleware helper.
 * Admins have global read on aggregates; supervisors and field workers are restricted
 * to their assigned area_code.
 */
export function requireAreaAccess(targetAreaCode: string | null | undefined, user: AuthenticatedRequest['user']): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!user.areaCode || !targetAreaCode) return false;
  return user.areaCode === targetAreaCode;
}
