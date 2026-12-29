import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import { assertTenantAccess } from '../products/products.service.js';
import {
  bulkImportCategories,
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from './categories.service.js';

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

export async function getCategories(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const categories = await listCategories(ctx.tenantId, ctx.branchId);
  res.json({ categories });
}

export async function addCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  try {
    const category = await createCategory(ctx.tenantId, req.body, ctx.branchId);
    res.status(201).json({ category });
  } catch {
    res.status(409).json({ message: 'Category already exists' });
  }
}

export async function importCategories(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const imported = await bulkImportCategories(tenantId, req.body.categories);
  res.status(201).json({ count: imported.length });
}

export async function editCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  try {
    const updated = await updateCategory(tenantId, String(req.params.id), req.body);
    if (!updated) {
      res.status(404).json({ message: 'Category not found' });
      return;
    }
    res.json({ message: 'Category updated' });
  } catch {
    res.status(409).json({ message: 'Category already exists' });
  }
}

export async function removeCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const tenantId = await resolveTenantId(req, res);
  if (!tenantId) return;

  const deleted = await deleteCategory(tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Category not found' });
    return;
  }
  res.status(204).send();
}
