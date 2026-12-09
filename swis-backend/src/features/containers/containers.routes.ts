import { Router } from 'express';
import { containersController } from './containers.controller';
import { authMiddleware } from '@shared/middlewares/auth.middleware';
import { requirePermission } from '@shared/middlewares/rbac.middleware';
import { validateRequest } from '@shared/middlewares/validate-request.middleware';
import { asyncHandler } from '@shared/utils/async-handler';
import {
  createContainerSchema,
  createRfidTagSchema,
  idParamSchema,
  listContainersQuerySchema,
  nearbyQuerySchema,
  updateContainerSchema,
  updateRfidTagSchema,
} from './containers.dto';

const router = Router();

router.use(authMiddleware);

// Static/specific routes before dynamic ':id' to avoid path collisions.
router.get(
  '/nearby',
  requirePermission('containers.read'),
  validateRequest({ query: nearbyQuerySchema }),
  asyncHandler(containersController.nearby),
);

router.post(
  '/rfid-tags',
  requirePermission('containers.create'),
  validateRequest({ body: createRfidTagSchema }),
  asyncHandler(containersController.attachRfidTag),
);

router.patch(
  '/rfid-tags/:id',
  requirePermission('containers.update'),
  validateRequest({ params: idParamSchema, body: updateRfidTagSchema }),
  asyncHandler(containersController.updateRfidTag),
);

router.get(
  '/',
  requirePermission('containers.read'),
  validateRequest({ query: listContainersQuerySchema }),
  asyncHandler(containersController.list),
);

router.get(
  '/:id',
  requirePermission('containers.read'),
  validateRequest({ params: idParamSchema }),
  asyncHandler(containersController.getById),
);

router.post(
  '/',
  requirePermission('containers.create'),
  validateRequest({ body: createContainerSchema }),
  asyncHandler(containersController.create),
);

router.patch(
  '/:id',
  requirePermission('containers.update'),
  validateRequest({ params: idParamSchema, body: updateContainerSchema }),
  asyncHandler(containersController.update),
);

router.delete(
  '/:id',
  requirePermission('containers.delete'),
  validateRequest({ params: idParamSchema }),
  asyncHandler(containersController.remove),
);

export { router as containersRoutes };
