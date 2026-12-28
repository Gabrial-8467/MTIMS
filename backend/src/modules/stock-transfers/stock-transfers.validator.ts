import { z } from 'zod';

export const createTransferSchema = z
  .object({
    fromWarehouseId: z.string().uuid('Select source warehouse'),
    toWarehouseId: z.string().uuid('Select destination warehouse'),
    productId: z.string().uuid('Select a product'),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
    notes: z.string().trim().max(240).optional().or(z.literal('')),
  })
  .refine((d) => d.fromWarehouseId !== d.toWarehouseId, {
    message: 'Source and destination warehouses must be different',
    path: ['toWarehouseId'],
  });

export const updateTransferStatusSchema = z.object({
  status: z.enum(['pending', 'completed', 'cancelled']),
});

export type CreateTransferInput = z.infer<typeof createTransferSchema>;
export type UpdateTransferStatusInput = z.infer<typeof updateTransferStatusSchema>;
