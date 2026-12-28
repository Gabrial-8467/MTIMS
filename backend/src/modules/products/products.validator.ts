import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(160),
  sku: z.string().trim().min(1, 'SKU is required').max(64),
  barcode: z.string().trim().max(64).optional().or(z.literal('')),
  categoryName: z.string().trim().max(80).optional().or(z.literal('')),
  unit: z.string().trim().min(1).max(24).default('pcs'),
  costPrice: z.coerce.number().min(0).default(0),
  sellingPrice: z.coerce.number().min(0),
  stock: z.coerce.number().int().min(0).default(0),
  minStock: z.coerce.number().int().min(0).default(5),
  isActive: z.boolean().default(true),
});

export const updateProductSchema = createProductSchema.partial();

export const bulkImportProductsSchema = z.object({
  products: z.array(createProductSchema).min(1, 'At least one product is required').max(500),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type BulkImportProductsInput = z.infer<typeof bulkImportProductsSchema>;
