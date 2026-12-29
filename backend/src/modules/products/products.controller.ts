import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  assertTenantAccess,
  bulkImportProducts,
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
} from './products.service.js';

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

export async function getProducts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const products = await listProducts(ctx.tenantId, search, ctx.branchId);
  res.json({ products });
}

export async function addProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  try {
    const product = await createProduct(ctx.tenantId, req.body, ctx.branchId);
    res.status(201).json({ product });
  } catch {
    res.status(409).json({ message: 'Product with this SKU already exists' });
  }
}

export async function editProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const id = String(req.params.id);
  const product = await updateProduct(tenantId, id, req.body);
  if (!product) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.json({ product });
}

export async function removeProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const id = String(req.params.id);
  const deleted = await deleteProduct(tenantId, id);
  if (!deleted) {
    res.status(404).json({ message: 'Product not found' });
    return;
  }
  res.status(204).send();
}

export async function importProducts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const imported = await bulkImportProducts(tenantId, req.body.products);
  res.status(201).json({ count: imported.length });
}
