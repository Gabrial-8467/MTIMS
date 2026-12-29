import { Router } from 'express';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { addRole, editRole, getRoles, removeRole } from './roles.controller.js';
import { createRoleSchema, updateRoleSchema } from './roles.validator.js';

export const rolesRouter = Router();

rolesRouter.use(requireAuth);

rolesRouter.get('/', getRoles);
rolesRouter.post('/', validate(createRoleSchema), addRole);
rolesRouter.patch('/:id', validate(updateRoleSchema), editRole);
rolesRouter.delete('/:id', removeRole);
