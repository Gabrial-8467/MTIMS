import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addCustomer,
  editCustomer,
  getCustomers,
  removeCustomer,
} from './customers.controller.js';
import { createCustomerSchema, updateCustomerSchema } from './customers.validator.js';

export const customersRouter = Router();

customersRouter.use(requireAuth);

customersRouter.get('/', getCustomers);
customersRouter.post('/', validate(createCustomerSchema), addCustomer);
customersRouter.patch('/:id', validate(updateCustomerSchema), editCustomer);
customersRouter.delete('/:id', removeCustomer);
