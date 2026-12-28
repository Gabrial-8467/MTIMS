import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { assertTenantAccess } from '../products/products.service.js';
import { adjustProductStock, getInventoryOverview } from './inventory.service.js';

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

export async function getInventory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const result = await getInventoryOverview(tenantId, search);
  res.json(result);
}

export async function adjustStock(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const product = await adjustProductStock(tenantId, String(req.params.id), req.body.stock);
  if (!product) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.json({ product });
}
