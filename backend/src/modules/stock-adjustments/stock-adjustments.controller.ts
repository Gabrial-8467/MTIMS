import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import { createAdjustment, listAdjustments } from './stock-adjustments.service.js';

export async function getAdjustments(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const adjustments = await listAdjustments(ctx.tenantId, ctx.branchId);
  res.json({ adjustments });
}

export async function addAdjustment(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const adjustment = await createAdjustment(ctx.tenantId, req.body, ctx.branchId);
  if (!adjustment) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.status(201).json({ adjustment });
}
