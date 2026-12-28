import { apiRequest } from '../../../lib/api-client';
import type { AuthUser } from '../../../stores/auth.store';

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}

export function loginApi(payload: { email: string; password: string }) {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: payload,
  });
}

export function registerApi(payload: {
  fullName: string;
  email: string;
  password: string;
}) {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export function logoutApi() {
  return apiRequest<void>('/auth/logout', {
    method: 'POST',
  });
}

export function refreshApi() {
  return apiRequest<AuthResponse>('/auth/refresh', {
    method: 'POST',
  });
}
