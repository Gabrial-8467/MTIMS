import { prisma } from '../../utils/prisma.js';
import type { CreateBranchInput, UpdateBranchInput } from './branches.validator.js';

export async function listBranches(tenantId: string) {
  return prisma.branch.findMany({
    where: { tenantId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createBranch(tenantId: string, input: CreateBranchInput) {
  return prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.branch.updateMany({
        where: { tenantId, isDefault: true },
        data: { isDefault: false },
      });
    }
    return tx.branch.create({
      data: {
        tenantId,
        name: input.name.trim(),
        code: input.code.trim().toUpperCase(),
        isDefault: Boolean(input.isDefault),
      },
    });
  });
}

export async function updateBranch(tenantId: string, id: string, input: UpdateBranchInput) {
  const existing = await prisma.branch.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.branch.updateMany({
        where: { tenantId, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }
    return tx.branch.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.code !== undefined ? { code: input.code.trim().toUpperCase() } : {}),
        ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
      },
    });
  });
}

export async function deleteBranch(tenantId: string, id: string): Promise<boolean> {
  const existing = await prisma.branch.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.branch.delete({ where: { id } });
  return true;
}
