import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  getBillingOverview,
  updatePaymentMethod,
  updateSubscriptionPlan,
} from './billing.service.js';

export async function getBilling(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const data = await getBillingOverview(ctx.tenantId);
  res.json(data);
}

export async function changePlan(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can manage subscription' });
    return;
  }

  const subscription = await updateSubscriptionPlan(ctx.tenantId, req.body);
  res.json({ subscription });
}

export async function savePaymentMethod(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can update payment method' });
    return;
  }

  const subscription = await updatePaymentMethod(ctx.tenantId, req.body);
  res.json({ subscription });
}
