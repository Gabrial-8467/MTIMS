import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { addSale, getSales, removeSale } from './sales.controller.js';
import { createSaleSchema } from './sales.validator.js';

export const salesRouter = Router();

salesRouter.use(requireAuth);

salesRouter.get('/', getSales);
salesRouter.post('/', validate(createSaleSchema), addSale);
salesRouter.delete('/:id', removeSale);
