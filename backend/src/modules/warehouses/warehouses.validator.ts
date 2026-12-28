import { z } from 'zod';

export const createWarehouseSchema = z.object({
  name: z.string().trim().min(1, 'Warehouse name is required').max(120),
  code: z.string().trim().min(1, 'Code is required').max(32),
  location: z.string().trim().max(160).default(''),
  capacity: z.coerce.number().int().min(0).default(1000),
  isActive: z.boolean().default(true),
});

export const updateWarehouseSchema = createWarehouseSchema.partial();

export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
