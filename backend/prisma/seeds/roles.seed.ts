import type { PrismaClient } from '@prisma/client';

export async function seedRoles(prisma: PrismaClient, tenantId: string) {
  const defaultRoles = [
    {
      name: 'Manager',
      permissions: ['Dashboard', 'Inventory', 'Products', 'Sales', 'Purchases', 'Reports', 'Employees'],
    },
    {
      name: 'Sales',
      permissions: ['Dashboard', 'POS Checkout', 'Sales', 'Customers'],
    },
    {
      name: 'Inventory',
      permissions: ['Dashboard', 'Products', 'Categories', 'Inventory', 'Stock Adjustments', 'Stock Transfers'],
    },
    {
      name: 'Purchases',
      permissions: ['Dashboard', 'Purchases', 'Suppliers', 'Products'],
    },
    {
      name: 'POS Cashier',
      permissions: ['POS Checkout', 'Sales'],
    },
  ];

  for (const r of defaultRoles) {
    await prisma.role.upsert({
      where: { tenantId_name: { tenantId, name: r.name } },
      update: { permissions: r.permissions },
      create: {
        tenantId,
        name: r.name,
        permissions: r.permissions,
      },
    });
  }

  console.log(`Seeded ${defaultRoles.length} roles for tenant:`, tenantId);
}
