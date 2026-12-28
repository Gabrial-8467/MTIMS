import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import {
  completeOnboarding,
  getOnboardingStatus,
} from './onboarding.service.js';

export async function submitOnboarding(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  try {
    const result = await completeOnboarding(req.user.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    console.error('Onboarding error:', err);
    res.status(500).json({ message: 'Failed to complete onboarding' });
  }
}

export async function onboardingStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const status = await getOnboardingStatus(req.user.id);
  res.json(status);
}
