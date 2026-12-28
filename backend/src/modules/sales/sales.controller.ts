import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { assertTenantAccess } from '../products/products.service.js';
import { createSale, deleteSale, listSales } from './sales.service.js';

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

export async function getSales(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const sales = await listSales(tenantId);
  res.json({ sales });
}

export async function addSale(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const sale = await createSale(tenantId, req.body);
  if (!sale) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.status(201).json({ sale });
}

export async function removeSale(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const deleted = await deleteSale(tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Sale not found' });
    return;
  }
  res.status(204).send();
}
