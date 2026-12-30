import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { resolveBranchContext } from '../../utils/branch-context.js';
import {
  getNotificationSettings,
  upsertNotificationSettings,
} from './notifications.service.js';

export async function getNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;

  const setting = await getNotificationSettings(ctx.tenantId);
  res.json({ setting });
}

export async function saveNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
  const ctx = await resolveBranchContext(req, res);
  if (!ctx) return;
  if (!ctx.isOwner) {
    res.status(403).json({ message: 'Only owner can update notification settings' });
    return;
  }

  const setting = await upsertNotificationSettings(ctx.tenantId, req.body);
  res.json({ setting });
}
