import { Router } from 'express';
import { fuelLogsController } from './fuel-logs.controller';
import { authMiddleware } from '@shared/middlewares/auth.middleware';
import { requirePermission } from '@shared/middlewares/rbac.middleware';
import { validateRequest } from '@shared/middlewares/validate-request.middleware';
import { asyncHandler } from '@shared/utils/async-handler';
import { createFuelLogSchema, listFuelLogsQuerySchema } from './fuel-logs.dto';

const router = Router();

router.use(authMiddleware);

router.get(
  '/',
  requirePermission('vehicles.read'),
  validateRequest({ query: listFuelLogsQuerySchema }),
  asyncHandler(fuelLogsController.list),
);

router.post(
  '/',
  requirePermission('vehicles.update'),
  validateRequest({ body: createFuelLogSchema }),
  asyncHandler(fuelLogsController.create),
);

export { router as fuelLogsRoutes };
