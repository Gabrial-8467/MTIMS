import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addSupplier,
  editSupplier,
  getSuppliers,
  removeSupplier,
} from './suppliers.controller.js';
import { createSupplierSchema, updateSupplierSchema } from './suppliers.validator.js';

export const suppliersRouter = Router();

suppliersRouter.use(requireAuth);

suppliersRouter.get('/', getSuppliers);
suppliersRouter.post('/', validate(createSupplierSchema), addSupplier);
suppliersRouter.patch('/:id', validate(updateSupplierSchema), editSupplier);
suppliersRouter.delete('/:id', removeSupplier);
