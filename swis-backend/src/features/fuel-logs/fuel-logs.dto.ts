import { z } from 'zod';

export const createFuelLogSchema = z.object({
  vehicleId: z.string().uuid(),
  liters: z.number().positive(),
  cost: z.number().positive(),
  odometerReading: z.number().nonnegative(),
  loggedAt: z.coerce.date().optional().default(new Date()),
});
export type CreateFuelLogDto = z.infer<typeof createFuelLogSchema>;

export const listFuelLogsQuerySchema = z.object({
  vehicleId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
export type ListFuelLogsQueryDto = z.infer<typeof listFuelLogsQuerySchema>;

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id format'),
});
