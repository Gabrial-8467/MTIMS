import type { PrismaClient } from '@prisma/client';

export const DEFAULT_PERMISSIONS = [
  'Dashboard',
  'Products',
  'Categories',
  'Inventory',
  'Stock Adjustments',
  'Stock Transfers',
  'POS Checkout',
  'Sales',
  'Purchases',
  'Customers',
  'Suppliers',
  'Reports',
  'Branches',
  'Employees',
  'Settings',
] as const;

export async function seedPermissions(prisma: PrismaClient, tenantId: string) {
  await prisma.role.upsert({
    where: { tenantId_name: { tenantId, name: 'Admin' } },
    update: { permissions: [...DEFAULT_PERMISSIONS] },
    create: {
      tenantId,
      name: 'Admin',
      permissions: [...DEFAULT_PERMISSIONS],
    },
  });

  console.log(`Seeded ${DEFAULT_PERMISSIONS.length} permissions for Admin role:`, tenantId);
  return DEFAULT_PERMISSIONS;
}
