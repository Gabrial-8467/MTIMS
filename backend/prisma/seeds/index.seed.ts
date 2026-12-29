import { PrismaClient } from '@prisma/client';
import { seedUserAndTenant } from './user.seed.js';
import { seedCategories } from './categories.seed.js';
import { seedProducts } from './products.seed.js';
import { seedWarehouses } from './warehouses.seed.js';
import { seedPermissions } from './permissions.seed.js';
import { seedRoles } from './roles.seed.js';

const prisma = new PrismaClient();

async function main() {
  const { tenantId } = await seedUserAndTenant(prisma);
  const categoryMap = await seedCategories(prisma, tenantId);
  await seedProducts(prisma, tenantId, categoryMap);
  await seedWarehouses(prisma, tenantId);
  await seedPermissions(prisma, tenantId);
  await seedRoles(prisma, tenantId);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
