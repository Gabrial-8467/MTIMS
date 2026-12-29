import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import { changePlan, getBilling, savePaymentMethod } from './billing.controller.js';

export const billingRouter = Router();

billingRouter.use(requireAuth);

billingRouter.get('/', getBilling);
billingRouter.patch('/plan', changePlan);
billingRouter.post('/payment-method', savePaymentMethod);
