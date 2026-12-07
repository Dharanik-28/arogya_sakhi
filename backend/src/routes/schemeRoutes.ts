import { Router } from 'express';
import {
  createScheme,
  deleteScheme,
  listSchemes,
  updateScheme,
} from '../controllers/schemeController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { createSchemeSchema } from '../validators/schemas.ts';

const router = Router();

router.get('/', listSchemes);
router.post('/', authenticateToken, requireRole('admin'), validateBody(createSchemeSchema), createScheme);
router.patch('/:id', authenticateToken, requireRole('admin'), validateBody(createSchemeSchema.partial()), updateScheme);
router.delete('/:id', authenticateToken, requireRole('admin'), deleteScheme);

export default router;
