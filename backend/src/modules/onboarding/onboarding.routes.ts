import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { onboardingStatus, submitOnboarding, updateTenantProfile } from './onboarding.controller.js';
import { onboardingSchema } from './onboarding.validator.js';

export const onboardingRouter = Router();

onboardingRouter.get('/status', requireAuth, onboardingStatus);
onboardingRouter.post('/', requireAuth, validate(onboardingSchema), submitOnboarding);
onboardingRouter.patch('/tenant', requireAuth, updateTenantProfile);
