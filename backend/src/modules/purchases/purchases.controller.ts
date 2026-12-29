import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import { createPurchase, deletePurchase, listPurchases, updatePurchase } from './purchases.service.js';

export async function getPurchases(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const purchases = await listPurchases(ctx.tenantId, ctx.branchId);
  res.json({ purchases });
}

export async function addPurchase(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const purchase = await createPurchase(ctx.tenantId, req.body, ctx.branchId);
  if (!purchase) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.status(201).json({ purchase });
}

export async function editPurchase(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const purchase = await updatePurchase(ctx.tenantId, String(req.params.id), req.body);
  if (!purchase) {
    res.status(404).json({ message: 'Purchase or product not found' });
    return;
  }
  res.json({ purchase });
}

export async function removePurchase(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const deleted = await deletePurchase(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Purchase not found' });
    return;
  }
  res.status(204).send();
}
