import { prisma } from '../../utils/prisma.js';
import type { CreateWarehouseInput, UpdateWarehouseInput } from './warehouses.validator.js';

export async function listWarehouses(tenantId: string, branchId?: string) {
  return prisma.warehouse.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createWarehouse(tenantId: string, input: CreateWarehouseInput, branchId?: string) {
  return prisma.warehouse.create({
    data: {
      tenantId,
      ...(branchId ? { branchId } : {}),
      name: input.name,
      code: input.code.toUpperCase(),
      location: input.location ?? '',
      capacity: input.capacity ?? 1000,
      isActive: input.isActive ?? true,
    },
  });
}

export async function updateWarehouse(
  tenantId: string,
  warehouseId: string,
  input: UpdateWarehouseInput
): Promise<boolean> {
  const result = await prisma.warehouse.updateMany({
    where: { id: warehouseId, tenantId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.code !== undefined ? { code: input.code.toUpperCase() } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
  return result.count > 0;
}

export async function deleteWarehouse(tenantId: string, warehouseId: string): Promise<boolean> {
  const result = await prisma.warehouse.deleteMany({
    where: { id: warehouseId, tenantId },
  });
  return result.count > 0;
}
