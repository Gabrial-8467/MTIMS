import { z } from 'zod';

export const createRoleSchema = z.object({
  name: z.string().trim().min(1).max(60),
  permissions: z.array(z.string().trim().min(1)).default([]),
});

export const updateRoleSchema = createRoleSchema.partial();

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
