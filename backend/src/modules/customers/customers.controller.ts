import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  createCustomer,
  deleteCustomer,
  listCustomers,
  updateCustomer,
} from './customers.service.js';

export async function getCustomers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const customers = await listCustomers(ctx.tenantId, ctx.branchId);
  res.json({ customers });
}

export async function addCustomer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const customer = await createCustomer(ctx.tenantId, req.body, ctx.branchId);
  res.status(201).json({ customer });
}

export async function editCustomer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const customer = await updateCustomer(ctx.tenantId, String(req.params.id), req.body);
  if (!customer) {
    res.status(404).json({ message: 'Customer not found' });
    return;
  }
  res.json({ customer });
}

export async function removeCustomer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const deleted = await deleteCustomer(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Customer not found' });
    return;
  }
  res.status(204).send();
}
