import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { addAdjustment, getAdjustments } from './stock-adjustments.controller.js';
import { createAdjustmentSchema } from './stock-adjustments.validator.js';

export const stockAdjustmentsRouter = Router();

stockAdjustmentsRouter.use(requireAuth);

stockAdjustmentsRouter.get('/', getAdjustments);
stockAdjustmentsRouter.post('/', validate(createAdjustmentSchema), addAdjustment);
