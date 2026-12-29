import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import { adjustProductStock, getInventoryOverview } from './inventory.service.js';

export async function getInventory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const result = await getInventoryOverview(ctx.tenantId, search, ctx.branchId);
  res.json(result);
}

export async function adjustStock(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const product = await adjustProductStock(ctx.tenantId, String(req.params.id), req.body.stock, ctx.branchId);
  if (!product) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.json({ product });
}
