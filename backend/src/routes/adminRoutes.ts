import { Router } from 'express';
import {
  createHealthWorker,
  createSupervisor,
  getAdminSummary,
  listSupervisorWorkers,
  listAuditLogs,
  listUsers,
  updateUserRole,
  updateUserStatus,
  updateSupervisorWorkerStatus,
} from '../controllers/adminController.ts';
import { authenticateToken, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  createHealthWorkerSchema,
  createSupervisorSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from '../validators/schemas.ts';
import { listSupervisorRegistrations } from '../controllers/beneficiaryController.ts';

const router = Router();

router.get('/admin/summary', authenticateToken, requireRole('admin', 'supervisor'), getAdminSummary);
router.get('/admin/users', authenticateToken, requireRole('admin'), listUsers);
router.post(
  '/admin/supervisors',
  authenticateToken,
  requireRole('admin'),
  validateBody(createSupervisorSchema),
  createSupervisor
);
router.get('/supervisor/workers', authenticateToken, requireRole('supervisor'), listSupervisorWorkers);
router.get(
  '/supervisor/registrations',
  authenticateToken,
  requireRole('supervisor'),
  listSupervisorRegistrations
);
router.post(
  '/supervisor/workers',
  authenticateToken,
  requireRole('supervisor'),
  validateBody(createHealthWorkerSchema),
  createHealthWorker
);
router.patch(
  '/supervisor/workers/:id/status',
  authenticateToken,
  requireRole('supervisor'),
  validateBody(updateUserStatusSchema),
  updateSupervisorWorkerStatus
);
router.patch(
  '/admin/users/:id/status',
  authenticateToken,
  requireRole('admin'),
  validateBody(updateUserStatusSchema),
  updateUserStatus
);
router.patch(
  '/admin/users/:id/role',
  authenticateToken,
  requireRole('admin'),
  validateBody(updateUserRoleSchema),
  updateUserRole
);
router.get('/audit-logs', authenticateToken, requireRole('admin'), listAuditLogs);

export default router;
