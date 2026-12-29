import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addTaxRate,
  editTaxRate,
  getTax,
  removeTaxRate,
  saveTaxSetting,
} from './tax.controller.js';
import {
  createTaxRateSchema,
  updateTaxRateSchema,
  upsertTaxSettingSchema,
} from './tax.validator.js';

export const taxRouter = Router();

taxRouter.use(requireAuth);

taxRouter.get('/', getTax);
taxRouter.put('/settings', validate(upsertTaxSettingSchema), saveTaxSetting);
taxRouter.post('/rates', validate(createTaxRateSchema), addTaxRate);
taxRouter.patch('/rates/:id', validate(updateTaxRateSchema), editTaxRate);
taxRouter.delete('/rates/:id', removeTaxRate);
