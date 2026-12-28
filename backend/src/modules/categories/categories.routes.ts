import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addCategory,
  editCategory,
  getCategories,
  importCategories,
  removeCategory,
} from './categories.controller.js';
import { bulkImportCategoriesSchema, createCategorySchema } from './categories.validator.js';

export const categoriesRouter = Router();

categoriesRouter.use(requireAuth);

categoriesRouter.get('/', getCategories);
categoriesRouter.post('/', validate(createCategorySchema), addCategory);
categoriesRouter.post('/bulk', validate(bulkImportCategoriesSchema), importCategories);
categoriesRouter.patch('/:id', validate(createCategorySchema), editCategory);
categoriesRouter.delete('/:id', removeCategory);
