import { prisma } from '../../utils/prisma.js';
import type { CreateCustomerInput, UpdateCustomerInput } from './customers.validator.js';

export async function listCustomers(tenantId: string, branchId?: string) {
  return prisma.customer.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createCustomer(tenantId: string, input: CreateCustomerInput, branchId?: string) {
  return prisma.customer.create({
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

export async function updateCustomer(tenantId: string, id: string, input: UpdateCustomerInput) {
  const existing = await prisma.customer.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.customer.update({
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

export async function deleteCustomer(tenantId: string, id: string): Promise<boolean> {
  const existing = await prisma.customer.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.customer.delete({ where: { id } });
  return true;
}
