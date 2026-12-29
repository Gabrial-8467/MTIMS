import bcrypt from 'bcryptjs';
import { prisma } from '../../utils/prisma.js';
import type { CreateEmployeeInput, UpdateEmployeeInput } from './employees.validator.js';

export async function listEmployees(tenantId: string, branchId?: string) {
  return prisma.employee.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createEmployee(
  tenantId: string,
  input: CreateEmployeeInput,
  branchId?: string,
) {
  let employeeCode = input.employeeCode?.trim();
  if (!employeeCode) {
    const count = await prisma.employee.count({ where: { tenantId } });
    employeeCode = `EMP-${String(count + 1).padStart(4, '0')}`;
  }

  const cleanEmail = input.email?.trim().toLowerCase() || null;

  return prisma.$transaction(async (tx) => {
    if (cleanEmail) {
      const rawPassword = input.password?.trim() || 'Employee@123';
      const passwordHash = await bcrypt.hash(rawPassword, 10);
      const user = await tx.user.upsert({
        where: { email: cleanEmail },
        update: { fullName: input.name.trim() },
        create: {
          fullName: input.name.trim(),
          email: cleanEmail,
          passwordHash,
        },
      });

      const existingMember = await tx.tenantMembership.findFirst({
        where: { tenantId, userId: user.id },
        select: { id: true },
      });
      if (existingMember) {
        await tx.tenantMembership.update({
          where: { id: existingMember.id },
          data: { role: (input.role?.trim() || 'staff').toLowerCase() },
        });
      } else {
        await tx.tenantMembership.create({
          data: {
            tenantId,
            userId: user.id,
            role: (input.role?.trim() || 'staff').toLowerCase(),
          },
        });
      }
    }

    return tx.employee.create({
      data: {
        tenantId,
        ...(branchId ? { branchId } : {}),
        employeeCode,
        name: input.name.trim(),
        role: input.role?.trim() || 'Sales',
        email: cleanEmail,
        phone: input.phone?.trim() || null,
        status: input.status ?? 'Active',
      },
    });
  });
}

export async function updateEmployee(
  tenantId: string,
  id: string,
  input: UpdateEmployeeInput,
) {
  const existing = await prisma.employee.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.employee.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.employeeCode !== undefined ? { employeeCode: input.employeeCode.trim() } : {}),
      ...(input.role !== undefined ? { role: input.role.trim() } : {}),
      ...(input.email !== undefined ? { email: input.email.trim() || null } : {}),
      ...(input.phone !== undefined ? { phone: input.phone.trim() || null } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
  });
}

export async function deleteEmployee(tenantId: string, id: string): Promise<boolean> {
  const existing = await prisma.employee.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.employee.delete({ where: { id } });
  return true;
}
