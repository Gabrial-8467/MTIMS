import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { prisma } from './prisma.js';

export interface BranchContext {
  tenantId: string;
  branchId?: string;
  isOwner: boolean;
}

export async function resolveBranchContext(
  req: AuthenticatedRequest,
  res: Response,
): Promise<BranchContext | null> {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return null;
  }

  const tenantId = req.get('x-tenant-id');
  if (!tenantId) {
    res.status(400).json({ message: 'Missing X-Tenant-ID header' });
    return null;
  }

  const membership = await prisma.tenantMembership.findFirst({
    where: { userId: req.user.id, tenantId },
    select: { role: true },
  });

  if (!membership) {
    res.status(403).json({ message: 'Forbidden' });
    return null;
  }

  const isOwner = membership.role.toLowerCase() === 'owner';
  const requestedBranchId = req.get('x-branch-id')?.trim();

  if (isOwner) {
    if (!requestedBranchId || requestedBranchId === 'all') {
      return { tenantId, branchId: undefined, isOwner: true };
    }
    return { tenantId, branchId: requestedBranchId, isOwner: true };
  }

  // Non-owners cannot view 'all' branches; lock to requested branch or default branch
  if (requestedBranchId && requestedBranchId !== 'all') {
    return { tenantId, branchId: requestedBranchId, isOwner: false };
  }

  const defaultBranch = await prisma.branch.findFirst({
    where: { tenantId, isDefault: true },
    select: { id: true },
  });

  return { tenantId, branchId: defaultBranch?.id, isOwner: false };
}
