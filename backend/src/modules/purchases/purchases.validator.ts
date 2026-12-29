import { z } from 'zod';

const purchaseItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1),
  unitCost: z.number().min(0).optional(),
  taxRate: z.number().min(0).max(100).optional(),
});

export const createPurchaseSchema = z.object({
  reference: z.string().trim().min(1).max(60).optional(),
  invoiceNo: z.string().trim().max(60).optional(),
  supplierName: z.string().trim().min(1).max(120).optional(),
  purchaseDate: z.string().optional(),
  expectedDelivery: z.string().optional(),
  paymentTerm: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['received', 'pending', 'cancelled']).optional(),
  items: z.array(purchaseItemSchema).min(1),
});

export type CreatePurchaseInput = z.infer<typeof createPurchaseSchema>;

export const updatePurchaseSchema = z.object({
  reference: z.string().trim().min(1).max(60).optional(),
  invoiceNo: z.string().trim().max(60).optional(),
  supplierName: z.string().trim().min(1).max(120).optional(),
  purchaseDate: z.string().optional(),
  expectedDelivery: z.string().optional(),
  paymentTerm: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['received', 'pending', 'cancelled']).optional(),
  items: z.array(purchaseItemSchema).min(1).optional(),
});

export type UpdatePurchaseInput = z.infer<typeof updatePurchaseSchema>;
