import { prisma } from '../../utils/prisma.js';

export async function getInventoryOverview(tenantId: string, search?: string, branchId?: string) {
  const rawProducts = await prisma.product.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true } },
      ...(branchId
        ? {
            branchStocks: {
              where: { branchId },
              select: { quantity: true },
            },
          }
        : {}),
    },
    orderBy: { stock: 'asc' },
  });

  const products = branchId
    ? rawProducts.map((p) => ({
        ...p,
        stock:
          (p as typeof p & { branchStocks?: Array<{ quantity: number }> }).branchStocks?.[0]
            ?.quantity ?? 0,
      }))
    : rawProducts;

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
  stock: number,
  branchId?: string
) {
  const existing = await prisma.product.findFirst({
    where: { id: productId, tenantId },
  });
  if (!existing) return null;

  if (branchId) {
    await prisma.branchStock.upsert({
      where: { branchId_productId: { branchId, productId } },
      update: { quantity: stock },
      create: { branchId, productId, quantity: stock },
    });
  }

  return prisma.product.update({
    where: { id: productId },
    data: { stock },
    include: { category: { select: { id: true, name: true } } },
  });
}
