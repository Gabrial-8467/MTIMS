import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier,
} from './suppliers.service.js';

export async function getSuppliers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const suppliers = await listSuppliers(ctx.tenantId, ctx.branchId);
  res.json({ suppliers });
}

export async function addSupplier(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const supplier = await createSupplier(ctx.tenantId, req.body, ctx.branchId);
  res.status(201).json({ supplier });
}

export async function editSupplier(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const supplier = await updateSupplier(ctx.tenantId, String(req.params.id), req.body);
  if (!supplier) {
    res.status(404).json({ message: 'Supplier not found' });
    return;
  }
  res.json({ supplier });
}

export async function removeSupplier(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const deleted = await deleteSupplier(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Supplier not found' });
    return;
  }
  res.status(204).send();
}
