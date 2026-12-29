import { prisma } from '../../utils/prisma.js';
import type { CreateAdjustmentInput } from './stock-adjustments.validator.js';

export async function listAdjustments(tenantId: string, branchId?: string) {
  return prisma.stockAdjustment.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    include: {
      product: { select: { id: true, name: true, sku: true, unit: true, stock: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createAdjustment(
  tenantId: string,
  input: CreateAdjustmentInput,
  branchId?: string,
) {
  const product = await prisma.product.findFirst({
    where: { id: input.productId, tenantId },
  });
  if (!product) return null;

  const newStock =
    input.type === 'increase'
      ? product.stock + input.quantity
      : Math.max(0, product.stock - input.quantity);

  const reference = `ADJ-${Date.now().toString().slice(-6)}`;

  return prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: product.id },
      data: { stock: newStock },
    });

    if (branchId) {
      await tx.branchStock.upsert({
        where: { branchId_productId: { branchId, productId: product.id } },
        update: { quantity: newStock },
        create: { branchId, productId: product.id, quantity: newStock },
      });
    }

    return tx.stockAdjustment.create({
      data: {
        tenantId,
        ...(branchId ? { branchId } : {}),
        reference,
        productId: product.id,
        type: input.type,
        quantity: input.quantity,
        reason: input.reason,
        notes: input.notes || null,
      },
      include: {
        product: { select: { id: true, name: true, sku: true, unit: true, stock: true } },
      },
    });
  });
}
