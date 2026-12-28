import { prisma } from '../../utils/prisma.js';
import type { CreateSaleInput } from './sales.validator.js';

export async function listSales(tenantId: string) {
  return prisma.sale.findMany({
    where: { tenantId },
    include: {
      items: {
        include: { product: { select: { id: true, name: true, sku: true, unit: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createSale(tenantId: string, input: CreateSaleInput) {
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

    return tx.sale.create({
      data: {
        tenantId,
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
