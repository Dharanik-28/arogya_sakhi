import { Router } from 'express';
import adminRoutes from './adminRoutes.ts';
import authRoutes from './authRoutes.ts';
import beneficiaryRoutes from './beneficiaryRoutes.ts';
import chatRoutes from './chatRoutes.ts';
import childRoutes from './childRoutes.ts';
import pregnancyRoutes from './pregnancyRoutes.ts';
import referralRoutes from './referralRoutes.ts';
import schemeRoutes from './schemeRoutes.ts';
import workerRoutes from './workerRoutes.ts';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'arogya-sakhi-api' });
});

router.use('/auth', authRoutes);
router.use('/', beneficiaryRoutes);
router.use('/', pregnancyRoutes);
router.use('/', childRoutes);
router.use('/schemes', schemeRoutes);
router.use('/referrals', referralRoutes);
router.use('/worker', workerRoutes);
router.use('/chat', chatRoutes);
router.use('/', adminRoutes);

export default router;
