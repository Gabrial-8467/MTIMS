import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { assertTenantAccess } from '../products/products.service.js';
import {
  createBranch,
  deleteBranch,
  listBranches,
  updateBranch,
} from './branches.service.js';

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

export async function getBranches(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const branches = await listBranches(tenantId);
  res.json({ branches });
}

export async function addBranch(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const branch = await createBranch(tenantId, req.body);
  res.status(201).json({ branch });
}

export async function editBranch(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const branch = await updateBranch(tenantId, String(req.params.id), req.body);
  if (!branch) {
    res.status(404).json({ message: 'Branch not found' });
    return;
  }
  res.json({ branch });
}

export async function removeBranch(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const deleted = await deleteBranch(tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Branch not found' });
    return;
  }
  res.status(204).send();
}
