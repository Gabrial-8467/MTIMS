import { prisma } from '../../utils/prisma.js';
import type { CreatePurchaseInput, UpdatePurchaseInput } from './purchases.validator.js';

export async function listPurchases(tenantId: string, branchId?: string) {
  return prisma.purchase.findMany({
    where: {
      tenantId,
      ...(branchId ? { branchId } : {}),
    },
    include: {
      items: {
        include: {
          product: {
            select: { id: true, name: true, sku: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createPurchase(
  tenantId: string,
  input: CreatePurchaseInput,
  branchId?: string,
) {
  const productIds = input.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { tenantId, id: { in: productIds } },
  });

  if (products.length !== productIds.length) {
    return null;
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const status = input.status ?? 'received';

  const itemsData = input.items.map((item) => {
    const product = productMap.get(item.productId)!;
    const unitCost = item.unitCost ?? product.costPrice;
    const taxRate = item.taxRate ?? 0;
    return {
      productId: item.productId,
      quantity: item.quantity,
      unitCost,
      taxRate,
      totalCost: unitCost * item.quantity * (1 + taxRate / 100),
    };
  });

  const totalAmount = itemsData.reduce((sum, i) => sum + i.totalCost, 0);
  let reference = input.reference?.trim();
  if (!reference) {
    const now = new Date();
    const year = now.getFullYear();
    const day = String(now.getDate()).padStart(2, '0');
    const existingCount = await prisma.purchase.count({ where: { tenantId } });
    const seq = String(existingCount + 1).padStart(2, '0');
    reference = `PUR${year}${day}${seq}`;
  }

  return prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.create({
      data: {
        tenantId,
        ...(branchId ? { branchId } : {}),
        reference,
        invoiceNo: input.invoiceNo?.trim() || null,
        supplierName: input.supplierName?.trim() || 'Default Supplier',
        ...(input.purchaseDate ? { purchaseDate: new Date(input.purchaseDate) } : {}),
        ...(input.expectedDelivery ? { expectedDelivery: new Date(input.expectedDelivery) } : {}),
        paymentTerm: input.paymentTerm?.trim() || 'Net 30',
        totalAmount,
        status,
        notes: input.notes?.trim() || null,
        items: {
          create: itemsData,
        },
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });

    if (status === 'received') {
      for (const item of itemsData) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
        if (branchId) {
          await tx.branchStock.upsert({
            where: { branchId_productId: { branchId, productId: item.productId } },
            update: { quantity: { increment: item.quantity } },
            create: { branchId, productId: item.productId, quantity: item.quantity },
          });
        }
      }
    }

    return purchase;
  });
}

export async function updatePurchase(tenantId: string, id: string, input: UpdatePurchaseInput) {
  const existing = await prisma.purchase.findFirst({
    where: { id, tenantId },
    include: { items: true },
  });
  if (!existing) return null;

  return prisma.$transaction(async (tx) => {
    let totalAmount = existing.totalAmount;
    let itemsData: Array<{
      productId: string;
      quantity: number;
      unitCost: number;
      taxRate: number;
      totalCost: number;
    }> | null = null;

    if (input.items && input.items.length > 0) {
      const productIds = input.items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { tenantId, id: { in: productIds } },
      });
      if (products.length !== productIds.length) {
        return null;
      }
      const productMap = new Map(products.map((p) => [p.id, p]));
      itemsData = input.items.map((item) => {
        const product = productMap.get(item.productId)!;
        const unitCost = item.unitCost ?? product.costPrice;
        const taxRate = item.taxRate ?? 0;
        return {
          productId: item.productId,
          quantity: item.quantity,
          unitCost,
          taxRate,
          totalCost: unitCost * item.quantity * (1 + taxRate / 100),
        };
      });
      totalAmount = itemsData.reduce((sum, i) => sum + i.totalCost, 0);
      await tx.purchaseItem.deleteMany({ where: { purchaseId: id } });
    }

    return tx.purchase.update({
      where: { id },
      data: {
        ...(input.reference !== undefined ? { reference: input.reference.trim() } : {}),
        ...(input.invoiceNo !== undefined ? { invoiceNo: input.invoiceNo.trim() || null } : {}),
        ...(input.supplierName !== undefined ? { supplierName: input.supplierName.trim() } : {}),
        ...(input.purchaseDate ? { purchaseDate: new Date(input.purchaseDate) } : {}),
        ...(input.expectedDelivery ? { expectedDelivery: new Date(input.expectedDelivery) } : {}),
        ...(input.paymentTerm !== undefined ? { paymentTerm: input.paymentTerm.trim() } : {}),
        ...(input.notes !== undefined ? { notes: input.notes.trim() || null } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        totalAmount,
        ...(itemsData ? { items: { create: itemsData } } : {}),
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });
  });
}

export async function deletePurchase(tenantId: string, id: string): Promise<boolean> {
  const existing = await prisma.purchase.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!existing) return false;

  await prisma.purchase.delete({ where: { id } });
  return true;
}
