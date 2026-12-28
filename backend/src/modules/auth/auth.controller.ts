import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import {
  AuthServiceError,
  REFRESH_TTL_MS,
  getUserById,
  loginUser,
  registerUser,
  revokeSessionByToken,
  rotateRefreshToken,
} from './auth.service.js';

const REFRESH_COOKIE_NAME = 'refresh_token';

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: REFRESH_TTL_MS,
  });
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const result = await registerUser(req.body, {
      userAgent: req.get('user-agent') ?? null,
      ipAddress: req.ip ?? null,
    });
    setRefreshCookie(res, result.refreshToken);
    res.status(201).json({ user: result.user, accessToken: result.accessToken });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      res.status(err.status).json({ message: err.message });
      return;
    }
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const result = await loginUser(req.body, {
      userAgent: req.get('user-agent') ?? null,
      ipAddress: req.ip ?? null,
    });
    if (result.refreshToken) {
      setRefreshCookie(res, result.refreshToken);
    }
    res.json({ user: result.user, accessToken: result.accessToken });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      res.status(err.status).json({ message: err.message });
      return;
    }
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  if (!token) {
    res.status(401).json({ message: 'Missing refresh token' });
    return;
  }

  try {
    const result = await rotateRefreshToken(token, {
      userAgent: req.get('user-agent') ?? null,
      ipAddress: req.ip ?? null,
    });
    if (result.refreshToken) {
      setRefreshCookie(res, result.refreshToken);
    }
    res.json({ user: result.user, accessToken: result.accessToken });
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
    if (err instanceof AuthServiceError) {
      res.status(err.status).json({ message: err.message });
      return;
    }
    res.status(401).json({ message: 'Invalid refresh token' });
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  if (token) {
    await revokeSessionByToken(token);
  }
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
  res.status(204).send();
}

export async function me(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }
  const user = await getUserById(req.user.id);
  if (!user) {
    res.status(401).json({ message: 'User not found' });
    return;
  }
  res.json({ user });
}
