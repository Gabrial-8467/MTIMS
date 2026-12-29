import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  createTaxRate,
  deleteTaxRate,
  getTaxConfig,
  updateTaxRate,
  upsertTaxSetting,
} from './tax.service.js';

export async function getTax(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const data = await getTaxConfig(ctx.tenantId);
  res.json(data);
}

export async function saveTaxSetting(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can update tax settings' });
    return;
  }

  const setting = await upsertTaxSetting(ctx.tenantId, req.body);
  res.json({ setting });
}

export async function addTaxRate(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can add tax rates' });
    return;
  }

  const rate = await createTaxRate(ctx.tenantId, req.body);
  res.status(201).json({ rate });
}

export async function editTaxRate(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can edit tax rates' });
    return;
  }

  const rate = await updateTaxRate(ctx.tenantId, String(req.params.id), req.body);
  if (!rate) {
    res.status(404).json({ message: 'Tax rate not found' });
    return;
  }
  res.json({ rate });
}

export async function removeTaxRate(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can delete tax rates' });
    return;
  }

  const deleted = await deleteTaxRate(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Tax rate not found' });
    return;
  }
  res.status(204).send();
}
