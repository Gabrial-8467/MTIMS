import type { PrismaClient } from '@prisma/client';

export async function seedWarehouses(prisma: PrismaClient, tenantId: string) {
  const items = [
    { name: 'Main Central Warehouse', code: 'WH-MAIN', location: 'New York, NY', capacity: 5000, isActive: true },
    { name: 'East Coast Hub', code: 'WH-EAST', location: 'Boston, MA', capacity: 2500, isActive: true },
    { name: 'Overflow Storage', code: 'WH-OVF', location: 'Newark, NJ', capacity: 1200, isActive: false },
  ];

  for (const w of items) {
    await prisma.warehouse.upsert({
      where: { tenantId_code: { tenantId, code: w.code } },
      update: {},
      create: { tenantId, ...w },
    });
  }

  console.log('Seeded 3 warehouses for tenant:', tenantId);
}
