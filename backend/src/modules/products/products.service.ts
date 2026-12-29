import { prisma } from '../../utils/prisma.js';
import type { CreateProductInput, UpdateProductInput } from './products.validator.js';

export async function assertTenantAccess(userId: string, tenantId: string): Promise<boolean> {
  const membership = await prisma.tenantMembership.findUnique({
    where: { userId_tenantId: { userId, tenantId } },
  });
  return Boolean(membership);
}

export async function listProducts(tenantId: string, search?: string, branchId?: string) {
  const products = await prisma.product.findMany({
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
    orderBy: { createdAt: 'desc' },
  });

  if (!branchId) return products;
  return products.map((p) => {
    const branchQty =
      (p as typeof p & { branchStocks?: Array<{ quantity: number }> }).branchStocks?.[0]?.quantity ??
      0;
    return { ...p, stock: branchQty };
  });
}

async function resolveCategoryId(
  tenantId: string,
  categoryName?: string
): Promise<string | null | undefined> {
  if (categoryName === undefined) return undefined;
  const trimmed = categoryName.trim();
  if (!trimmed) return null;
  const category = await prisma.category.upsert({
    where: { tenantId_name: { tenantId, name: trimmed } },
    update: {},
    create: { tenantId, name: trimmed },
  });
  return category.id;
}

export async function createProduct(tenantId: string, input: CreateProductInput, branchId?: string) {
  const categoryId = await resolveCategoryId(tenantId, input.categoryName);
  return prisma.product.create({
    data: {
      tenantId,
      ...(branchId ? { branchId } : {}),
      categoryId: categoryId ?? null,
      name: input.name,
      sku: input.sku,
      barcode: input.barcode || null,
      unit: input.unit,
      costPrice: input.costPrice,
      sellingPrice: input.sellingPrice,
      stock: input.stock,
      minStock: input.minStock,
      isActive: input.isActive,
      ...(branchId
        ? {
            branchStocks: {
              create: { branchId, quantity: input.stock ?? 0 },
            },
          }
        : {}),
    },
    include: { category: { select: { id: true, name: true } } },
  });
}

export async function updateProduct(
  tenantId: string,
  productId: string,
  input: UpdateProductInput
) {
  const existing = await prisma.product.findFirst({
    where: { id: productId, tenantId },
  });
  if (!existing) return null;

  const categoryId = await resolveCategoryId(tenantId, input.categoryName);

  return prisma.product.update({
    where: { id: productId },
    data: {
      ...(categoryId !== undefined ? { categoryId } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.sku !== undefined ? { sku: input.sku } : {}),
      ...(input.barcode !== undefined ? { barcode: input.barcode || null } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
      ...(input.costPrice !== undefined ? { costPrice: input.costPrice } : {}),
      ...(input.sellingPrice !== undefined ? { sellingPrice: input.sellingPrice } : {}),
      ...(input.stock !== undefined ? { stock: input.stock } : {}),
      ...(input.minStock !== undefined ? { minStock: input.minStock } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: { category: { select: { id: true, name: true } } },
  });
}

export async function deleteProduct(tenantId: string, productId: string): Promise<boolean> {
  const result = await prisma.product.deleteMany({
    where: { id: productId, tenantId },
  });
  return result.count > 0;
}

export async function bulkImportProducts(
  tenantId: string,
  items: CreateProductInput[]
) {
  return prisma.$transaction(
    items.map((item) =>
      prisma.product.upsert({
        where: { tenantId_sku: { tenantId, sku: item.sku } },
        update: {
          name: item.name,
          barcode: item.barcode || null,
          unit: item.unit,
          costPrice: item.costPrice,
          sellingPrice: item.sellingPrice,
          stock: item.stock,
          minStock: item.minStock,
          isActive: item.isActive,
        },
        create: {
          tenantId,
          name: item.name,
          sku: item.sku,
          barcode: item.barcode || null,
          unit: item.unit,
          costPrice: item.costPrice,
          sellingPrice: item.sellingPrice,
          stock: item.stock,
          minStock: item.minStock,
          isActive: item.isActive,
        },
      })
    )
  );
}
