import { prisma } from '../../utils/prisma.js';
import type { CreateSupplierInput, UpdateSupplierInput } from './suppliers.validator.js';

export async function listSuppliers(tenantId: string, branchId?: string) {
  return prisma.supplier.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createSupplier(tenantId: string, input: CreateSupplierInput, branchId?: string) {
  return prisma.supplier.create({
    data: {
      tenantId,
      ...(branchId ? { branchId } : {}),
      name: input.name.trim(),
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
    },
  });
}

export async function updateSupplier(tenantId: string, id: string, input: UpdateSupplierInput) {
  const existing = await prisma.supplier.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.supplier.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone.trim() || null } : {}),
      ...(input.email !== undefined ? { email: input.email.trim() || null } : {}),
      ...(input.address !== undefined ? { address: input.address.trim() || null } : {}),
      ...(input.notes !== undefined ? { notes: input.notes.trim() || null } : {}),
    },
  });
}

export async function deleteSupplier(tenantId: string, id: string): Promise<boolean> {
  const existing = await prisma.supplier.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.supplier.delete({ where: { id } });
  return true;
}
