import { z } from 'zod';

export const upsertTaxSettingSchema = z.object({
  registrationType: z.enum(['GST', 'VAT', 'SALES_TAX', 'EIN', 'NONE']).optional(),
  taxId: z.string().trim().max(60).optional(),
  legalName: z.string().trim().max(120).optional(),
  registeredAddress: z.string().trim().max(250).optional(),
  defaultTaxRateId: z.string().uuid().nullable().optional(),
  taxCalculation: z.enum(['exclusive', 'inclusive']).optional(),
  enableTaxOnSales: z.boolean().optional(),
  enableTaxOnPurchases: z.boolean().optional(),
});

export const createTaxRateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  rate: z.number().min(0).max(100),
  type: z.string().trim().min(1).max(30).optional(),
  isActive: z.boolean().optional(),
});

export const updateTaxRateSchema = createTaxRateSchema.partial();

export type UpsertTaxSettingInput = z.infer<typeof upsertTaxSettingSchema>;
export type CreateTaxRateInput = z.infer<typeof createTaxRateSchema>;
export type UpdateTaxRateInput = z.infer<typeof updateTaxRateSchema>;
