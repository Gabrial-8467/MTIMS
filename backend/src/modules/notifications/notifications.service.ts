import { prisma } from '../../utils/prisma.js';

const DEFAULT_PREFERENCES = [
  { id: 'low_stock', email: true, inApp: true },
  { id: 'out_of_stock', email: true, inApp: true },
  { id: 'purchase_orders', email: true, inApp: true },
  { id: 'sales_updates', email: false, inApp: true },
  { id: 'billing', email: true, inApp: true },
  { id: 'security', email: true, inApp: true },
];

export async function getNotificationSettings(tenantId: string) {
  let setting = await prisma.notificationSetting.findUnique({ where: { tenantId } });

  if (!setting) {
    setting = await prisma.notificationSetting.create({
      data: {
        tenantId,
        enabled: true,
        emailChannel: true,
        inAppChannel: true,
        preferences: DEFAULT_PREFERENCES,
      },
    });
  }

  return setting;
}

export async function upsertNotificationSettings(
  tenantId: string,
  input: {
    enabled?: boolean;
    emailChannel?: boolean;
    inAppChannel?: boolean;
    preferences?: Array<{ id: string; email: boolean; inApp: boolean }>;
  },
) {
  return prisma.notificationSetting.upsert({
    where: { tenantId },
    update: {
      ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
      ...(input.emailChannel !== undefined ? { emailChannel: input.emailChannel } : {}),
      ...(input.inAppChannel !== undefined ? { inAppChannel: input.inAppChannel } : {}),
      ...(input.preferences !== undefined ? { preferences: input.preferences } : {}),
    },
    create: {
      tenantId,
      enabled: input.enabled ?? true,
      emailChannel: input.emailChannel ?? true,
      inAppChannel: input.inAppChannel ?? true,
      preferences: input.preferences ?? DEFAULT_PREFERENCES,
    },
  });
}
