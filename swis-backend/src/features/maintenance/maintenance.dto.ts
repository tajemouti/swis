import { z } from 'zod';

export const maintenanceCategoryEnum = z.enum(['PREVENTIVE', 'CORRECTIVE']);
export const maintenanceStatusEnum = z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED']);

export const createMaintenanceTypeSchema = z.object({
  name: z.string().min(1).max(100),
  category: maintenanceCategoryEnum,
});
export type CreateMaintenanceTypeDto = z.infer<typeof createMaintenanceTypeSchema>;

export const createMaintenanceSchema = z.object({
  vehicleId: z.string().uuid(),
  maintenanceTypeId: z.string().uuid(),
  scheduledDate: z.coerce.date(),
  notes: z.string().max(2000).optional(),
});
export type CreateMaintenanceDto = z.infer<typeof createMaintenanceSchema>;

export const updateMaintenanceStatusSchema = z.object({
  status: maintenanceStatusEnum,
  cost: z.number().nonnegative().optional(),
  notes: z.string().max(2000).optional(),
  performedBy: z.string().uuid().optional(),
});
export type UpdateMaintenanceStatusDto = z.infer<typeof updateMaintenanceStatusSchema>;

export const listMaintenanceQuerySchema = z.object({
  vehicleId: z.string().uuid().optional(),
  status: maintenanceStatusEnum.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
export type ListMaintenanceQueryDto = z.infer<typeof listMaintenanceQuerySchema>;

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id format'),
});
