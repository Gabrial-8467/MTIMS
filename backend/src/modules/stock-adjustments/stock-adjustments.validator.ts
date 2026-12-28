import { z } from 'zod';

export const createAdjustmentSchema = z.object({
  productId: z.string().uuid('Select a product'),
  type: z.enum(['increase', 'decrease']),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  reason: z.string().trim().min(1, 'Reason is required').max(120),
  notes: z.string().trim().max(240).optional().or(z.literal('')),
});

export type CreateAdjustmentInput = z.infer<typeof createAdjustmentSchema>;
