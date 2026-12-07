import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  handleBeneficiaryChat,
  handleWorkerChat,
  listWorkerAssistantBeneficiaries,
} from '../controllers/chatController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { chatRequestSchema, workerAssistantRequestSchema } from '../validators/schemas.ts';

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many assistant messages. Please wait a minute and try again.' },
});

router.get(
  '/worker/beneficiaries',
  authenticateToken,
  requireRole('field_worker'),
  listWorkerAssistantBeneficiaries
);
router.post(
  '/worker',
  authenticateToken,
  requireRole('field_worker'),
  chatLimiter,
  validateBody(workerAssistantRequestSchema),
  handleWorkerChat
);
router.post(
  '/beneficiary',
  authenticateToken,
  requireRole('beneficiary'),
  chatLimiter,
  validateBody(chatRequestSchema),
  handleBeneficiaryChat
);
router.post(
  '/',
  authenticateToken,
  requireRole('beneficiary'),
  chatLimiter,
  validateBody(chatRequestSchema),
  handleBeneficiaryChat
);

export default router;
