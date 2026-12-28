import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { prisma } from '../../utils/prisma.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt.js';
import type { LoginInput, RegisterInput } from './auth.validator.js';

export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export class AuthServiceError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function registerUser(
  input: RegisterInput,
  meta: { userAgent: string | null; ipAddress: string | null }
) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AuthServiceError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: { fullName: input.fullName, email: input.email, passwordHash },
    select: { id: true, email: true, fullName: true },
  });

  const familyId = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  const refreshToken = signRefreshToken({ sub: user.id, sessionId, familyId });

  await prisma.session.create({
    data: {
      id: sessionId,
      userId: user.id,
      familyId,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    },
  });

  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  return { user, accessToken, refreshToken };
}

export async function loginUser(
  input: LoginInput,
  meta: { userAgent: string | null; ipAddress: string | null }
) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new AuthServiceError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AuthServiceError('Invalid email or password', 401);
  }

  const familyId = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  const refreshToken = signRefreshToken({ sub: user.id, sessionId, familyId });

  await prisma.session.create({
    data: {
      id: sessionId,
      userId: user.id,
      familyId,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    },
  });

  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  return {
    user: { id: user.id, email: user.email, fullName: user.fullName },
    accessToken,
    refreshToken,
  };
}

export async function rotateRefreshToken(
  token: string,
  meta: { userAgent: string | null; ipAddress: string | null }
) {
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new AuthServiceError('Invalid refresh token', 401);
  }

  const session = await prisma.session.findUnique({
    where: { id: payload.sessionId },
    include: { user: { select: { id: true, email: true, fullName: true } } },
  });

  if (!session || session.expiresAt < new Date()) {
    throw new AuthServiceError('Session expired or revoked', 401);
  }

  if (session.revokedAt) {
    const msSinceRevoked = Date.now() - session.revokedAt.getTime();
    if (msSinceRevoked < 10_000) {
      // Grace window for concurrent/StrictMode refresh calls
      const accessToken = signAccessToken({ sub: session.user.id, email: session.user.email });
      return { user: session.user, accessToken, refreshToken: null };
    }
    await prisma.session.updateMany({
      where: { familyId: session.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AuthServiceError('Session expired or revoked', 401);
  }

  if (session.refreshTokenHash !== hashToken(token)) {
    await prisma.session.updateMany({
      where: { familyId: session.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AuthServiceError('Invalid refresh token', 401);
  }

  const newSessionId = crypto.randomUUID();
  const newRefreshToken = signRefreshToken({
    sub: session.userId,
    sessionId: newSessionId,
    familyId: session.familyId,
  });

  await prisma.$transaction([
    prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    }),
    prisma.session.create({
      data: {
        id: newSessionId,
        userId: session.userId,
        familyId: session.familyId,
        refreshTokenHash: hashToken(newRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
      },
    }),
  ]);

  const accessToken = signAccessToken({ sub: session.user.id, email: session.user.email });
  return { user: session.user, accessToken, refreshToken: newRefreshToken };
}

export async function revokeSessionByToken(token: string): Promise<void> {
  try {
    const payload = verifyRefreshToken(token);
    await prisma.session.updateMany({
      where: { familyId: payload.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  } catch {
    // ignore invalid token on logout
  }
}

export async function getUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, fullName: true },
  });
}
