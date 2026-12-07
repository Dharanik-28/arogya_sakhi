import { Router } from 'express';
import {
  createAncVisit,
  createPregnancy,
  listAncVisits,
  listPregnancies,
  reviewPregnancyFlag,
} from '../controllers/pregnancyController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  createAncVisitSchema,
  createPregnancySchema,
  reviewPregnancyFlagSchema,
} from '../validators/schemas.ts';

const router = Router();

router.get('/pregnancies', authenticateToken, listPregnancies);
router.post('/pregnancies', authenticateToken, validateBody(createPregnancySchema), createPregnancy);
router.patch(
  '/pregnancies/:id/review-flag',
  authenticateToken,
  requireRole('field_worker', 'supervisor', 'admin'),
  validateBody(reviewPregnancyFlagSchema),
  reviewPregnancyFlag
);

router.get('/anc-visits', authenticateToken, listAncVisits);
router.post(
  '/anc-visits',
  authenticateToken,
  requireRole('field_worker', 'supervisor'),
  validateBody(createAncVisitSchema),
  createAncVisit
);

export default router;
