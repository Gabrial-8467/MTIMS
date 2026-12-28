import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addTransfer,
  changeTransferStatus,
  getTransfers,
  removeTransfer,
} from './stock-transfers.controller.js';
import { createTransferSchema, updateTransferStatusSchema } from './stock-transfers.validator.js';

export const stockTransfersRouter = Router();

stockTransfersRouter.use(requireAuth);

stockTransfersRouter.get('/', getTransfers);
stockTransfersRouter.post('/', validate(createTransferSchema), addTransfer);
stockTransfersRouter.patch('/:id/status', validate(updateTransferStatusSchema), changeTransferStatus);
stockTransfersRouter.delete('/:id', removeTransfer);
