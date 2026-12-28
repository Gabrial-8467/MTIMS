import bcrypt from 'bcryptjs';
import type { PrismaClient } from '@prisma/client';

export async function seedUserAndTenant(prisma: PrismaClient) {
  const email = 'owner@shop.com';
  const passwordHash = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      fullName: 'John Doe',
      passwordHash,
      isVerified: true,
    },
  });

  console.log('Seeded user:', user.email);

  let membership = await prisma.tenantMembership.findFirst({
    where: { userId: user.id },
  });

  if (!membership) {
    const tenant = await prisma.tenant.create({
      data: {
        name: 'Sunrise Mart',
        slug: 'sunrise-mart',
        businessType: 'retail',
        businessModel: 'single',
        country: 'US',
        timeZone: 'UTC',
        currency: 'USD',
        plan: 'trial',
        onboardingCompleted: true,
      },
    });

    await prisma.branch.create({
      data: {
        tenantId: tenant.id,
        name: 'Main Branch',
        code: 'MAIN',
        isDefault: true,
      },
    });

    membership = await prisma.tenantMembership.create({
      data: {
        userId: user.id,
        tenantId: tenant.id,
        role: 'OWNER',
      },
    });
  }

  return { user, tenantId: membership.tenantId };
}
