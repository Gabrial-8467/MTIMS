import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addEmployee,
  editEmployee,
  getEmployees,
  removeEmployee,
} from './employees.controller.js';
import { createEmployeeSchema, updateEmployeeSchema } from './employees.validator.js';

export const employeesRouter = Router();

employeesRouter.use(requireAuth);

employeesRouter.get('/', getEmployees);
employeesRouter.post('/', validate(createEmployeeSchema), addEmployee);
employeesRouter.patch('/:id', validate(updateEmployeeSchema), editEmployee);
employeesRouter.delete('/:id', removeEmployee);
