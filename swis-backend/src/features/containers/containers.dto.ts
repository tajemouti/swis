import { z } from 'zod';

export const containerStatusEnum = z.enum(['ACTIVE', 'DAMAGED', 'REMOVED']);

export const createContainerSchema = z.object({
  code: z.string().min(1).max(50),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  zone: z.string().max(100).optional(),
  capacityLiters: z.number().positive().optional(),
  collectionFrequencyDays: z.number().int().positive().optional(),
  status: containerStatusEnum.optional().default('ACTIVE'),
});
export type CreateContainerDto = z.infer<typeof createContainerSchema>;

export const updateContainerSchema = createContainerSchema.partial();
export type UpdateContainerDto = z.infer<typeof updateContainerSchema>;

export const listContainersQuerySchema = z.object({
  zone: z.string().optional(),
  status: containerStatusEnum.optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
export type ListContainersQueryDto = z.infer<typeof listContainersQuerySchema>;

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().positive().max(50000).optional().default(1000), // meters, capped at 50km
});
export type NearbyQueryDto = z.infer<typeof nearbyQuerySchema>;

export const createRfidTagSchema = z.object({
  containerId: z.string().uuid(),
  tagUid: z.string().min(1).max(100),
});
export type CreateRfidTagDto = z.infer<typeof createRfidTagSchema>;

export const updateRfidTagSchema = z.object({
  isActive: z.boolean(),
});
export type UpdateRfidTagDto = z.infer<typeof updateRfidTagSchema>;

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id format'),
});
