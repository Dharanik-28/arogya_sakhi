import { Router } from 'express';
import {
  createReferral,
  listReferrals,
  updateReferralStatus,
} from '../controllers/referralController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { createReferralSchema, updateReferralSchema } from '../validators/schemas.ts';

const router = Router();

router.get('/', authenticateToken, listReferrals);
router.post('/', authenticateToken, validateBody(createReferralSchema), createReferral);
router.patch(
  '/:id',
  authenticateToken,
  requireRole('field_worker', 'supervisor', 'admin'),
  validateBody(updateReferralSchema),
  updateReferralStatus
);

export default router;
