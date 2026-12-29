import { prisma } from '../../utils/prisma.js';
import type { CreateTransferInput } from './stock-transfers.validator.js';

export async function listTransfers(tenantId: string, branchId?: string) {
  return prisma.stockTransfer.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    include: {
      fromWarehouse: { select: { id: true, name: true, code: true } },
      toWarehouse: { select: { id: true, name: true, code: true } },
      product: { select: { id: true, name: true, sku: true, unit: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createTransfer(
  tenantId: string,
  input: CreateTransferInput,
  branchId?: string,
) {
  const reference = `TRF-${Date.now().toString().slice(-6)}`;
  return prisma.stockTransfer.create({
    data: {
      tenantId,
      ...(branchId ? { branchId } : {}),
      reference,
      fromWarehouseId: input.fromWarehouseId,
      toWarehouseId: input.toWarehouseId,
      productId: input.productId,
      quantity: input.quantity,
      notes: input.notes || null,
      status: 'pending',
    },
    include: {
      fromWarehouse: { select: { id: true, name: true, code: true } },
      toWarehouse: { select: { id: true, name: true, code: true } },
      product: { select: { id: true, name: true, sku: true, unit: true } },
    },
  });
}

export async function updateTransferStatus(
  tenantId: string,
  transferId: string,
  status: 'pending' | 'completed' | 'cancelled'
): Promise<boolean> {
  const result = await prisma.stockTransfer.updateMany({
    where: { id: transferId, tenantId },
    data: { status },
  });
  return result.count > 0;
}

export async function deleteTransfer(tenantId: string, transferId: string): Promise<boolean> {
  const result = await prisma.stockTransfer.deleteMany({
    where: { id: transferId, tenantId },
  });
  return result.count > 0;
}
