import { Router } from 'express';
import {
  createBeneficiary,
  getBeneficiaryById,
  listBeneficiaries,
  updateBeneficiaryRegistrationStatus,
  withdrawConsent,
} from '../controllers/beneficiaryController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  createBeneficiarySchema,
  updateBeneficiaryRegistrationStatusSchema,
} from '../validators/schemas.ts';

const router = Router();

router.get('/beneficiaries', authenticateToken, listBeneficiaries);
router.post(
  '/beneficiaries',
  authenticateToken,
  requireRole('field_worker', 'supervisor', 'admin'),
  validateBody(createBeneficiarySchema),
  createBeneficiary
);
router.patch(
  '/beneficiaries/:id/registration-status',
  authenticateToken,
  requireRole('supervisor', 'admin'),
  validateBody(updateBeneficiaryRegistrationStatusSchema),
  updateBeneficiaryRegistrationStatus
);
router.get('/beneficiaries/:id', authenticateToken, getBeneficiaryById);
router.patch('/consents/:id/withdraw', authenticateToken, withdrawConsent);

export default router;
