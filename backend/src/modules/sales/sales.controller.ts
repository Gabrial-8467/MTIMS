import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import { createSale, deleteSale, listSales } from './sales.service.js';

export async function getSales(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const sales = await listSales(ctx.tenantId, ctx.branchId);
  res.json({ sales });
}

export async function addSale(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const sale = await createSale(ctx.tenantId, req.body, ctx.branchId);
  if (!sale) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.status(201).json({ sale });
}

export async function removeSale(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const deleted = await deleteSale(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Sale not found' });
    return;
  }
  res.status(204).send();
}
