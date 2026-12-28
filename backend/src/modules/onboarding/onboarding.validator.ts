import { z } from 'zod';

export const onboardingSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required').max(120),
  businessType: z.enum(['retail', 'wholesale', 'pharmacy', 'grocery']),
  businessModel: z.enum(['single', 'multi']),
  country: z.string().trim().min(2, 'Country is required').max(60),
  timeZone: z.string().trim().min(2, 'Time zone is required').max(60),
  branchName: z.string().trim().min(1, 'Branch name is required').max(120),
  branchCode: z.string().trim().min(1, 'Branch code is required').max(20),
  currency: z.enum(['USD', 'INR', 'GBP', 'EUR']).default('USD'),
  plan: z.enum(['trial', 'starter', 'growth']).default('trial'),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
