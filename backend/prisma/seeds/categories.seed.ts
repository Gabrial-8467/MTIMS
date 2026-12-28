import type { PrismaClient } from '@prisma/client';

export async function seedCategories(prisma: PrismaClient, tenantId: string) {
  const categoryNames = ['Electronics', 'Wearables'];
  const map: Record<string, string> = {};

  for (const name of categoryNames) {
    const category = await prisma.category.upsert({
      where: { tenantId_name: { tenantId, name } },
      update: {},
      create: { tenantId, name },
    });
    map[name] = category.id;
  }

  console.log('Seeded categories:', categoryNames.join(', '));
  return map;
}
