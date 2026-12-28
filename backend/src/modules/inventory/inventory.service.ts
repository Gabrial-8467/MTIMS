import { prisma } from '../../utils/prisma.js';

export async function getInventoryOverview(tenantId: string, search?: string) {
  const products = await prisma.product.findMany({
    where: {
      tenantId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: { category: { select: { id: true, name: true } } },
    orderBy: { stock: 'asc' },
  });

  const inStockCount = products.filter((p) => p.stock > p.minStock).length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  return {
    products,
    summary: {
      totalCount: products.length,
      inStockCount,
      lowStockCount,
      outOfStockCount,
    },
  };
}

export async function adjustProductStock(
  tenantId: string,
  productId: string,
  stock: number
) {
  const existing = await prisma.product.findFirst({
    where: { id: productId, tenantId },
  });
  if (!existing) return null;

  return prisma.product.update({
    where: { id: productId },
    data: { stock },
    include: { category: { select: { id: true, name: true } } },
  });
}
