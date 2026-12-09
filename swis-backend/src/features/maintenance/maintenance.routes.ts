import { Router } from 'express';
import { maintenanceController } from './maintenance.controller';
import { authMiddleware } from '@shared/middlewares/auth.middleware';
import { requirePermission } from '@shared/middlewares/rbac.middleware';
import { validateRequest } from '@shared/middlewares/validate-request.middleware';
import { asyncHandler } from '@shared/utils/async-handler';
import {
  createMaintenanceSchema,
  createMaintenanceTypeSchema,
  idParamSchema,
  listMaintenanceQuerySchema,
  updateMaintenanceStatusSchema,
} from './maintenance.dto';

const router = Router();

router.use(authMiddleware);

router.get(
  '/maintenance-types',
  requirePermission('maintenance.read'),
  asyncHandler(maintenanceController.listTypes),
);

router.post(
  '/maintenance-types',
  requirePermission('maintenance.create'),
  validateRequest({ body: createMaintenanceTypeSchema }),
  asyncHandler(maintenanceController.createType),
);

router.get(
  '/',
  requirePermission('maintenance.read'),
  validateRequest({ query: listMaintenanceQuerySchema }),
  asyncHandler(maintenanceController.list),
);

router.get(
  '/:id',
  requirePermission('maintenance.read'),
  validateRequest({ params: idParamSchema }),
  asyncHandler(maintenanceController.getById),
);

router.post(
  '/',
  requirePermission('maintenance.create'),
  validateRequest({ body: createMaintenanceSchema }),
  asyncHandler(maintenanceController.create),
);

router.patch(
  '/:id/status',
  requirePermission('maintenance.update'),
  validateRequest({ params: idParamSchema, body: updateMaintenanceStatusSchema }),
  asyncHandler(maintenanceController.updateStatus),
);

export { router as maintenanceRoutes };
