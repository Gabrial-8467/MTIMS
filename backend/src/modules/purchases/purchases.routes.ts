import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { addPurchase, editPurchase, getPurchases, removePurchase } from './purchases.controller.js';
import { createPurchaseSchema, updatePurchaseSchema } from './purchases.validator.js';

export const purchasesRouter = Router();

purchasesRouter.use(requireAuth);

purchasesRouter.get('/', getPurchases);
purchasesRouter.post('/', validate(createPurchaseSchema), addPurchase);
purchasesRouter.patch('/:id', validate(updatePurchaseSchema), editPurchase);
purchasesRouter.delete('/:id', removePurchase);
