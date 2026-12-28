import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addWarehouse,
  editWarehouse,
  getWarehouses,
  removeWarehouse,
} from './warehouses.controller.js';
import { createWarehouseSchema, updateWarehouseSchema } from './warehouses.validator.js';

export const warehousesRouter = Router();

warehousesRouter.use(requireAuth);

warehousesRouter.get('/', getWarehouses);
warehousesRouter.post('/', validate(createWarehouseSchema), addWarehouse);
warehousesRouter.patch('/:id', validate(updateWarehouseSchema), editWarehouse);
warehousesRouter.delete('/:id', removeWarehouse);
