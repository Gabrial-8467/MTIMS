import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import { getNotifications, saveNotifications } from './notifications.controller.js';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get('/', getNotifications);
notificationsRouter.put('/', saveNotifications);
