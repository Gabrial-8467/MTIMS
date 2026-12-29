import { prisma } from '../../utils/prisma.js';

export async function getBillingOverview(tenantId: string) {
  let subscription = await prisma.subscription.findUnique({ where: { tenantId } });

  if (!subscription) {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    subscription = await prisma.subscription.create({
      data: {
        tenantId,
        planName: 'Pro Plan',
        billingCycle: 'Yearly',
        status: 'Active',
        amount: 9999,
        validTill: nextYear,
        nextBillingDate: nextYear,
        cardBrand: null,
        cardLast4: null,
        cardExpiry: null,
      },
    });
  }

  const [productsCount, usersCount, branchesCount, invoices] = await Promise.all([
    prisma.product.count({ where: { tenantId } }),
    prisma.tenantMembership.count({ where: { tenantId } }),
    prisma.branch.count({ where: { tenantId } }),
    prisma.billingInvoice.findMany({
      where: { tenantId },
      orderBy: { issuedAt: 'desc' },
    }),
  ]);

  return {
    subscription,
    features: [
      'Unlimited Products',
      'Up to 10 Users',
      'Multi-Branch',
      'POS (Point of Sale)',
      'Advanced Reports',
      'Priority Support',
    ],
    limits: {
      products: null,
      users: 10,
      branches: 10,
    },
    usage: {
      products: productsCount,
      users: usersCount,
      branches: branchesCount,
    },
    invoices,
  };
}

export async function updateSubscriptionPlan(
  tenantId: string,
  input: { planName?: string; billingCycle?: string; status?: string; amount?: number },
) {
  const computedAmount =
    input.amount !== undefined
      ? input.amount
      : input.billingCycle === 'Monthly'
        ? 999
        : input.billingCycle === 'Yearly'
          ? 9999
          : undefined;

  return prisma.subscription.update({
    where: { tenantId },
    data: {
      ...(input.planName !== undefined ? { planName: input.planName } : {}),
      ...(input.billingCycle !== undefined ? { billingCycle: input.billingCycle } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(computedAmount !== undefined ? { amount: computedAmount } : {}),
    },
  });
}

export async function updatePaymentMethod(
  tenantId: string,
  input: { cardBrand: string; cardLast4: string; cardExpiry: string },
) {
  return prisma.subscription.update({
    where: { tenantId },
    data: {
      cardBrand: input.cardBrand,
      cardLast4: input.cardLast4,
      cardExpiry: input.cardExpiry,
    },
  });
}
