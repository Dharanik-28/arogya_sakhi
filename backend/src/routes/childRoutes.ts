import { Router } from 'express';
import {
  createChild,
  createGrowthRecord,
  listChildren,
  listGrowthRecords,
} from '../controllers/childController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { createChildSchema, createGrowthRecordSchema } from '../validators/schemas.ts';

const router = Router();

router.get('/children', authenticateToken, listChildren);
router.post('/children', authenticateToken, validateBody(createChildSchema), createChild);

router.get('/growth-records', authenticateToken, listGrowthRecords);
router.post(
  '/growth-records',
  authenticateToken,
  requireRole('field_worker', 'supervisor'),
  validateBody(createGrowthRecordSchema),
  createGrowthRecord
);

export default router;
