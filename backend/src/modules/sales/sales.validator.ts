import { z } from 'zod';

export const createSaleSchema = z.object({
  customerName: z.string().trim().max(120).default('Walk-in Customer'),
  productId: z.string().uuid('Select a product'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  notes: z.string().trim().max(240).optional().or(z.literal('')),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
