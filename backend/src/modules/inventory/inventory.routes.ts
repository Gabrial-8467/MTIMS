import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { adjustStock, getInventory } from './inventory.controller.js';
import { adjustStockSchema } from './inventory.validator.js';

export const inventoryRouter = Router();

inventoryRouter.use(requireAuth);

inventoryRouter.get('/', getInventory);
inventoryRouter.patch('/:id/adjust', validate(adjustStockSchema), adjustStock);
