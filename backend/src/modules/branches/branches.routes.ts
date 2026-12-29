import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import {
  addBranch,
  editBranch,
  getBranches,
  removeBranch,
} from './branches.controller.js';
import { createBranchSchema, updateBranchSchema } from './branches.validator.js';

export const branchesRouter = Router();

branchesRouter.use(requireAuth);

branchesRouter.get('/', getBranches);
branchesRouter.post('/', validate(createBranchSchema), addBranch);
branchesRouter.patch('/:id', validate(updateBranchSchema), editBranch);
branchesRouter.delete('/:id', removeBranch);
