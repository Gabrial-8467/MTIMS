import type { Response } from 'express';
import { prisma } from '../../utils/prisma.js';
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


export async function updateTenantProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }
  const tenantId = req.get('x-tenant-id');
  if (!tenantId) {
    res.status(400).json({ message: 'Missing X-Tenant-ID header' });
    return;
  }
  const membership = await prisma.tenantMembership.findFirst({
    where: { userId: req.user.id, tenantId },
    select: { role: true },
  });
  if (!membership || membership.role.toLowerCase() !== 'owner') {
    res.status(403).json({ message: 'Forbidden' });
    return;
  }

  const { name, currency } = req.body as { name?: string; currency?: string };
  const tenant = await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      ...(name?.trim() ? { name: name.trim() } : {}),
      ...(currency?.trim() ? { currency: currency.trim() as never } : {}),
    },
  });

  res.json({ tenant });
}
