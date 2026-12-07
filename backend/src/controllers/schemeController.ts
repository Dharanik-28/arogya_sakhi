import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { healthRepository } from '../repositories/healthRepository.ts';

export async function listSchemes(req: Request, res: Response): Promise<void> {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  let schemes = await healthRepository.listSchemes();

  if (category && category !== 'all') {
    schemes = schemes.filter((s) => s.category === category);
  }

  if (query) {
    schemes = schemes.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(query) ||
        s.nameTe.toLowerCase().includes(query) ||
        s.category.toLowerCase().includes(query) ||
        s.summaryEn.toLowerCase().includes(query) ||
        s.summaryTe.toLowerCase().includes(query) ||
        s.eligibilityNotes.toLowerCase().includes(query) ||
        s.documentsNeeded.some((document) => document.toLowerCase().includes(query))
    );
  }

  res.json({ schemes });
}

export async function createScheme(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scheme = await healthRepository.createScheme(req.body);
  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'SCHEME_CREATED',
    tableName: 'schemes',
    recordId: scheme.id,
  });

  res.status(201).json({ scheme });
}

export async function updateScheme(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const scheme = await healthRepository.updateScheme(req.params.id, req.body);
  if (!scheme) {
    res.status(404).json({ error: 'Scheme not found.' });
    return;
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'SCHEME_UPDATED',
    tableName: 'schemes',
    recordId: scheme.id,
  });

  res.json({ scheme });
}

export async function deleteScheme(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const deleted = await healthRepository.deleteScheme(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Scheme not found.' });
    return;
  }

  await healthRepository.recordAudit({
    actorId: req.user.id,
    action: 'SCHEME_DELETED',
    tableName: 'schemes',
    recordId: req.params.id,
  });

  res.json({ deleted: true });
}
