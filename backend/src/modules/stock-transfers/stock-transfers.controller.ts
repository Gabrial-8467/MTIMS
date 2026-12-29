import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  createTransfer,
  deleteTransfer,
  listTransfers,
  updateTransferStatus,
} from './stock-transfers.service.js';

export async function getTransfers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const transfers = await listTransfers(ctx.tenantId, ctx.branchId);
  res.json({ transfers });
}

export async function addTransfer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const transfer = await createTransfer(ctx.tenantId, req.body, ctx.branchId);
  res.status(201).json({ transfer });
}

export async function changeTransferStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const updated = await updateTransferStatus(ctx.tenantId, String(req.params.id), req.body.status);
  if (!updated) {
    res.status(404).json({ message: 'Stock transfer not found' });
    return;
  }
  res.json({ message: 'Status updated' });
}

export async function removeTransfer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const deleted = await deleteTransfer(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Stock transfer not found' });
    return;
  }
  res.status(204).send();
}
