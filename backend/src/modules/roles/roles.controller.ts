import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import { createRole, deleteRole, listRoles, updateRole } from './roles.service.js';

export async function getRoles(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const roles = await listRoles(ctx.tenantId);
  res.json({ roles });
}

export async function addRole(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can create roles' });
    return;
  }

  try {
    const role = await createRole(ctx.tenantId, req.body);
    res.status(201).json({ role });
  } catch {
    res.status(409).json({ message: 'Role with this name already exists' });
  }
}

export async function editRole(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can edit roles' });
    return;
  }

  const role = await updateRole(ctx.tenantId, String(req.params.id), req.body);
  if (!role) {
    res.status(404).json({ message: 'Role not found' });
    return;
  }
  res.json({ role });
}

export async function removeRole(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can delete roles' });
    return;
  }

  const deleted = await deleteRole(ctx.tenantId, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ message: 'Role not found' });
    return;
  }
  res.status(204).send();
}
