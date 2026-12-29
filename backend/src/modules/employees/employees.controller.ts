import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  createEmployee,
  deleteEmployee,
  listEmployees,
  updateEmployee,
} from './employees.service.js';

export async function getEmployees(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const employees = await listEmployees(ctx.tenantId, ctx.branchId);
  res.json({ employees });
}

export async function addEmployee(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const employee = await createEmployee(ctx.tenantId, req.body, ctx.branchId);
  res.status(201).json({ employee });
}

export async function editEmployee(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const employee = await updateEmployee(ctx.tenantId, String(req.params.id), req.body);
  if (!employee) {
    res.status(404).json({ message: 'Employee not found' });
    return;
  }
  res.json({ employee });
}

export async function removeEmployee(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const deleted = await deleteEmployee(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Employee not found' });
    return;
  }
  res.status(204).send();
}
