import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(80),
});

export const bulkImportCategoriesSchema = z.object({
  categories: z.array(createCategorySchema).min(1).max(500),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
