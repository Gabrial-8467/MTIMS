import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { assertTenantAccess } from '../products/products.service.js';
import {
  createTransfer,
  deleteTransfer,
  listTransfers,
  updateTransferStatus,
} from './stock-transfers.service.js';

async function resolveTenantId(req: AuthenticatedRequest, res: Response): Promise<string | null> {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return null;
  }
  const tenantId = req.get('x-tenant-id');
  if (!tenantId) {
    res.status(400).json({ message: 'Missing X-Tenant-ID header' });
    return null;
  }
  const allowed = await assertTenantAccess(req.user.id, tenantId);
  if (!allowed) {
    res.status(403).json({ message: 'Forbidden' });
    return null;
  }
  return tenantId;
}

export async function getTransfers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const transfers = await listTransfers(tenantId);
  res.json({ transfers });
}

export async function addTransfer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const transfer = await createTransfer(tenantId, req.body);
  res.status(201).json({ transfer });
}

export async function changeTransferStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const updated = await updateTransferStatus(tenantId, String(req.params.id), req.body.status);
  if (!updated) {
    res.status(404).json({ message: 'Stock transfer not found' });
    return;
  }
  res.json({ message: 'Status updated' });
}

export async function removeTransfer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const deleted = await deleteTransfer(tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Stock transfer not found' });
    return;
  }
  res.status(204).send();
}
