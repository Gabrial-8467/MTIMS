import crypto from 'node:crypto';
import { prisma } from '../../utils/prisma.js';
import type { OnboardingInput } from './onboarding.validator.js';

export async function completeOnboarding(userId: string, input: OnboardingInput) {
  const existingMembership = await prisma.tenantMembership.findFirst({
    where: { userId },
    include: {
      tenant: {
        include: { branches: true },
      },
    },
  });

  if (existingMembership) {
    const defaultBranch =
      existingMembership.tenant.branches.find((b) => b.isDefault) ??
      existingMembership.tenant.branches[0];
    return {
      tenant: {
        id: existingMembership.tenant.id,
        name: existingMembership.tenant.name,
        slug: existingMembership.tenant.slug,
        role: existingMembership.role,
        currency: existingMembership.tenant.currency,
      },
      branch: defaultBranch
        ? {
            id: defaultBranch.id,
            tenantId: defaultBranch.tenantId,
            name: defaultBranch.name,
            code: defaultBranch.code,
            isDefault: defaultBranch.isDefault,
          }
        : null,
    };
  }

  const baseSlug = input.businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const slug = `${baseSlug || 'tenant'}-${crypto.randomBytes(3).toString('hex')}`;

  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: input.businessName,
        slug,
        businessType: input.businessType,
        businessModel: input.businessModel,
        country: input.country,
        timeZone: input.timeZone,
        currency: input.currency,
        plan: input.plan,
        onboardingCompleted: true,
      },
    });

    const branch = await tx.branch.create({
      data: {
        tenantId: tenant.id,
        name: input.branchName,
        code: input.branchCode.toUpperCase(),
        isDefault: true,
      },
    });

    const membership = await tx.tenantMembership.create({
      data: {
        userId,
        tenantId: tenant.id,
        role: 'OWNER',
      },
    });

    return {
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        role: membership.role,
        currency: tenant.currency,
      },
      branch: {
        id: branch.id,
        tenantId: branch.tenantId,
        name: branch.name,
        code: branch.code,
        isDefault: branch.isDefault,
      },
    };
  });
}

export async function getOnboardingStatus(userId: string) {
  const membership = await prisma.tenantMembership.findFirst({
    where: { userId },
    include: {
      tenant: {
        include: { branches: true },
      },
    },
  });

  if (!membership) {
    return { completed: false, tenant: null, branch: null };
  }

  const defaultBranch =
    membership.tenant.branches.find((b) => b.isDefault) ??
    membership.tenant.branches[0] ??
    null;

  return {
    completed: membership.tenant.onboardingCompleted,
    tenant: {
      id: membership.tenant.id,
      name: membership.tenant.name,
      slug: membership.tenant.slug,
      role: membership.role,
      currency: membership.tenant.currency,
    },
    branch: defaultBranch
      ? {
          id: defaultBranch.id,
          tenantId: defaultBranch.tenantId,
          name: defaultBranch.name,
          code: defaultBranch.code,
          isDefault: defaultBranch.isDefault,
        }
      : null,
  };
}
