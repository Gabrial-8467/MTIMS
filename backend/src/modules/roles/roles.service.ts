import { prisma } from '../../utils/prisma.js';
import type { CreateRoleInput, UpdateRoleInput } from './roles.validator.js';

export async function listRoles(tenantId: string) {
  return prisma.role.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createRole(tenantId: string, input: CreateRoleInput) {
  return prisma.role.create({
    data: {
      tenantId,
      name: input.name.trim(),
      permissions: input.permissions ?? [],
    },
  });
}

export async function updateRole(tenantId: string, id: string, input: UpdateRoleInput) {
  const existing = await prisma.role.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.role.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.permissions !== undefined ? { permissions: input.permissions } : {}),
    },
  });
}

export async function deleteRole(tenantId: string, id: string): Promise<boolean> {
  const existing = await prisma.role.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.role.delete({ where: { id } });
  return true;
}
