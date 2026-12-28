import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { addProduct, editProduct, getProducts, importProducts, removeProduct } from './products.controller.js';
import { bulkImportProductsSchema, createProductSchema, updateProductSchema } from './products.validator.js';

export const productsRouter = Router();

productsRouter.use(requireAuth);

productsRouter.get('/', getProducts);
productsRouter.post('/', validate(createProductSchema), addProduct);
productsRouter.post('/bulk', validate(bulkImportProductsSchema), importProducts);
productsRouter.patch('/:id', validate(updateProductSchema), editProduct);
productsRouter.delete('/:id', removeProduct);
