import { Router } from 'express';
import { login, logout, me, refresh, register } from './auth.controller.js';
import { requireAuth, validate } from '../../middlewares/auth.middleware.js';
import { loginSchema, registerSchema } from './auth.validator.js';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), register);
authRouter.post('/login', validate(loginSchema), login);
authRouter.post('/refresh', refresh);
authRouter.post('/logout', logout);
authRouter.get('/me', requireAuth, me);
