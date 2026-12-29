import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import { assertTenantAccess } from '../products/products.service.js';
import {
  createWarehouse,
  deleteWarehouse,
  listWarehouses,
  updateWarehouse,
} from './warehouses.service.js';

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

export async function getWarehouses(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const warehouses = await listWarehouses(ctx.tenantId, ctx.branchId);
  res.json({ warehouses });
}

export async function addWarehouse(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  try {
    const warehouse = await createWarehouse(ctx.tenantId, req.body, ctx.branchId);
    res.status(201).json({ warehouse });
  } catch {
    res.status(409).json({ message: 'Warehouse with this code already exists' });
  }
}

export async function editWarehouse(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const updated = await updateWarehouse(tenantId, String(req.params.id), req.body);
  if (!updated) {
    res.status(404).json({ message: 'Warehouse not found' });
    return;
  }
  res.json({ message: 'Warehouse updated' });
}

export async function removeWarehouse(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const deleted = await deleteWarehouse(tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Warehouse not found' });
    return;
  }
  res.status(204).send();
}
