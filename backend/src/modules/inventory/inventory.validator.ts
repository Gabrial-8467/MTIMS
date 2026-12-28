import { z } from 'zod';

export const adjustStockSchema = z.object({
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
});

export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
