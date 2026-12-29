import { prisma } from '../../utils/prisma.js';
import type { CreateCategoryInput } from './categories.validator.js';

export async function listCategories(tenantId: string, branchId?: string) {
  return prisma.category.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    include: { _count: { select: { products: true } } },
    orderBy: { name: 'asc' },
  });
}

export async function createCategory(tenantId: string, input: CreateCategoryInput, branchId?: string) {
  return prisma.category.create({
    data: { tenantId, ...(branchId ? { branchId } : {}), name: input.name },
  });
}

export async function bulkImportCategories(
  tenantId: string,
  items: CreateCategoryInput[]
) {
  return prisma.$transaction(
    items.map((item) =>
      prisma.category.upsert({
        where: { tenantId_name: { tenantId, name: item.name } },
        update: {},
        create: { tenantId, name: item.name },
      })
    )
  );
}

export async function updateCategory(
  tenantId: string,
  categoryId: string,
  input: CreateCategoryInput
): Promise<boolean> {
  const result = await prisma.category.updateMany({
    where: { id: categoryId, tenantId },
    data: { name: input.name },
  });
  return result.count > 0;
}

export async function deleteCategory(tenantId: string, categoryId: string): Promise<boolean> {
  const result = await prisma.category.deleteMany({
    where: { id: categoryId, tenantId },
  });
  return result.count > 0;
}
