import { prisma } from '../../utils/prisma.js';
import type {
  CreateTaxRateInput,
  UpdateTaxRateInput,
  UpsertTaxSettingInput,
} from './tax.validator.js';

export async function getTaxConfig(tenantId: string) {
  const [setting, rates] = await Promise.all([
    prisma.taxSetting.findUnique({ where: { tenantId } }),
    prisma.taxRate.findMany({ where: { tenantId }, orderBy: { createdAt: 'asc' } }),
  ]);

  return {
    setting,
    rates,
    registrationTypes: ['GST', 'VAT', 'SALES_TAX', 'EIN', 'NONE'],
    taxCalculations: [
      { value: 'exclusive', label: 'On Item Price (Exclusive Tax)' },
      { value: 'inclusive', label: 'Inclusive of Tax' },
    ],
  };
}

export async function upsertTaxSetting(tenantId: string, input: UpsertTaxSettingInput) {
  return prisma.taxSetting.upsert({
    where: { tenantId },
    update: {
      ...(input.registrationType !== undefined ? { registrationType: input.registrationType } : {}),
      ...(input.taxId !== undefined ? { taxId: input.taxId || null } : {}),
      ...(input.legalName !== undefined ? { legalName: input.legalName || null } : {}),
      ...(input.registeredAddress !== undefined
        ? { registeredAddress: input.registeredAddress || null }
        : {}),
      ...(input.defaultTaxRateId !== undefined ? { defaultTaxRateId: input.defaultTaxRateId } : {}),
      ...(input.taxCalculation !== undefined ? { taxCalculation: input.taxCalculation } : {}),
      ...(input.enableTaxOnSales !== undefined ? { enableTaxOnSales: input.enableTaxOnSales } : {}),
      ...(input.enableTaxOnPurchases !== undefined
        ? { enableTaxOnPurchases: input.enableTaxOnPurchases }
        : {}),
    },
    create: {
      tenantId,
      registrationType: input.registrationType ?? 'GST',
      taxId: input.taxId || null,
      legalName: input.legalName || null,
      registeredAddress: input.registeredAddress || null,
      defaultTaxRateId: input.defaultTaxRateId ?? null,
      taxCalculation: input.taxCalculation ?? 'exclusive',
      enableTaxOnSales: input.enableTaxOnSales ?? true,
      enableTaxOnPurchases: input.enableTaxOnPurchases ?? true,
    },
  });
}

export async function createTaxRate(tenantId: string, input: CreateTaxRateInput) {
  return prisma.taxRate.create({
    data: {
      tenantId,
      name: input.name.trim(),
      rate: input.rate,
      type: input.type?.trim() || 'GST',
      isActive: input.isActive ?? true,
    },
  });
}

export async function updateTaxRate(tenantId: string, id: string, input: UpdateTaxRateInput) {
  const existing = await prisma.taxRate.findFirst({ where: { id, tenantId }, select: { id: true } });
  if (!existing) return null;

  return prisma.taxRate.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.rate !== undefined ? { rate: input.rate } : {}),
      ...(input.type !== undefined ? { type: input.type.trim() } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deleteTaxRate(tenantId: string, id: string): Promise<boolean> {
  const existing = await prisma.taxRate.findFirst({ where: { id, tenantId }, select: { id: true } });
  if (!existing) return false;

  await prisma.taxRate.delete({ where: { id } });
  return true;
}
