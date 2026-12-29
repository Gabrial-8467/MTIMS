import { z } from 'zod';

export const createEmployeeSchema = z.object({
  name: z.string().trim().min(1).max(120),
  employeeCode: z.string().trim().max(30).optional(),
  role: z.string().trim().min(1).max(50).optional(),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional(),
  password: z.string().min(6).max(100).optional().or(z.literal('')),
  status: z.enum(['Active', 'On Leave', 'Inactive']).optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
