import { Router } from 'express';
import {
  getPrioritisedFollowUps,
  listMyRegisteredBeneficiaries,
} from '../controllers/workerController.ts';
import { listWorkerLocations } from '../controllers/beneficiaryController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';

const router = Router();

router.get('/locations', authenticateToken, requireRole('field_worker', 'supervisor'), listWorkerLocations);
router.get(
  '/beneficiaries',
  authenticateToken,
  requireRole('field_worker', 'supervisor'),
  listMyRegisteredBeneficiaries
);

router.get(
  '/follow-ups',
  authenticateToken,
  requireRole('field_worker', 'supervisor', 'admin'),
  getPrioritisedFollowUps
);

export default router;
