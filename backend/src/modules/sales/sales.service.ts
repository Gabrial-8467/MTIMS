import { prisma } from '../../utils/prisma.js';
import type { CreateSaleInput } from './sales.validator.js';

export async function listSales(tenantId: string, branchId?: string) {
  return prisma.sale.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    include: {
      items: {
        include: { product: { select: { id: true, name: true, sku: true, unit: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createSale(tenantId: string, input: CreateSaleInput, branchId?: string) {
  const product = await prisma.product.findFirst({
    where: { id: input.productId, tenantId },
  });
  if (!product) return null;

  const unitPrice = product.sellingPrice;
  const totalPrice = unitPrice * input.quantity;
  const reference = `SAL-${Date.now().toString().slice(-6)}`;

  return prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: product.id },
      data: { stock: Math.max(0, product.stock - input.quantity) },
    });

    if (branchId) {
      await tx.branchStock.upsert({
        where: { branchId_productId: { branchId, productId: product.id } },
        update: { quantity: { decrement: input.quantity } },
        create: { branchId, productId: product.id, quantity: 0 },
      });
    }

    return tx.sale.create({
      data: {
        tenantId,
        ...(branchId ? { branchId } : {}),
        reference,
        customerName: input.customerName || 'Walk-in Customer',
        totalAmount: totalPrice,
        status: 'completed',
        notes: input.notes || null,
        items: {
          create: [
            {
              productId: product.id,
              quantity: input.quantity,
              unitPrice,
              totalPrice,
            },
          ],
        },
      },
      include: {
        items: {
          include: { product: { select: { id: true, name: true, sku: true, unit: true } } },
        },
      },
    });
  });
}

export async function deleteSale(tenantId: string, saleId: string): Promise<boolean> {
  const result = await prisma.sale.deleteMany({
    where: { id: saleId, tenantId },
  });
  return result.count > 0;
}
