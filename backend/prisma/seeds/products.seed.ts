import type { PrismaClient } from '@prisma/client';

export async function seedProducts(
  prisma: PrismaClient,
  tenantId: string,
  categoryMap: Record<string, string> = {}
) {
  const sampleProducts = [
    {
      name: 'Wireless Headphones',
      sku: 'WH-1001',
      unit: 'Pcs',
      costPrice: 18.5,
      sellingPrice: 30.0,
      stock: 42,
      minStock: 10,
      categoryId: categoryMap['Electronics'] ?? null,
    },
    {
      name: 'Bluetooth Speaker',
      sku: 'BS-2002',
      unit: 'Pcs',
      costPrice: 22.0,
      sellingPrice: 35.0,
      stock: 4,
      minStock: 8,
      categoryId: categoryMap['Electronics'] ?? null,
    },
    {
      name: 'Smart Watch',
      sku: 'SW-3003',
      unit: 'Pcs',
      costPrice: 45.0,
      sellingPrice: 75.0,
      stock: 0,
      minStock: 5,
      categoryId: categoryMap['Wearables'] ?? null,
    },
  ];

  const mainBranch = await prisma.branch.findFirst({
    where: { tenantId, isDefault: true },
    select: { id: true },
  });

  for (const p of sampleProducts) {
    const product = await prisma.product.upsert({
      where: { tenantId_sku: { tenantId, sku: p.sku } },
      update: {
        categoryId: p.categoryId,
        ...(mainBranch ? { branchId: mainBranch.id } : {}),
      },
      create: {
        tenantId,
        ...(mainBranch ? { branchId: mainBranch.id } : {}),
        ...p,
      },
    });

    if (mainBranch) {
      await prisma.branchStock.upsert({
        where: { branchId_productId: { branchId: mainBranch.id, productId: product.id } },
        update: { quantity: p.stock },
        create: { branchId: mainBranch.id, productId: product.id, quantity: p.stock },
      });
    }
  }

  console.log('Seeded 3 products for main branch:', mainBranch?.id ?? tenantId);
}
