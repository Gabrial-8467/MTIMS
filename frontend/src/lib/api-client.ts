import { useAuthStore } from '../stores/auth.store';
import { useTenantStore } from '../stores/tenant.store';
import { useBranchStore } from '../stores/branch.store';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function getFriendlyErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return 'Please check the entered details and try again.';
    case 401:
      return 'Your session has expired or your credentials are invalid. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource could not be found.';
    case 409:
      return 'An account with this information already exists.';
    case 429:
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return 'Something went wrong on our end. Please try again shortly.';
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  _retried?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { accessToken } = useAuthStore.getState();
  const { activeTenant } = useTenantStore.getState();
  const { activeBranch } = useBranchStore.getState();

  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (activeTenant) {
    headers.set('X-Tenant-ID', activeTenant.id);
  }
  if (activeBranch) {
    headers.set('X-Branch-ID', activeBranch.id);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (
    response.status === 401 &&
    !options._retried &&
    path !== '/auth/refresh' &&
    path !== '/auth/login' &&
    path !== '/auth/register'
  ) {
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshRes.ok) {
      const refreshed = (await refreshRes.json()) as {
        user: { id: string; email: string; fullName: string };
        accessToken: string;
      };
      useAuthStore.getState().setAuth(refreshed.user, refreshed.accessToken);
      return apiRequest<T>(path, { ...options, _retried: true });
    }
    useAuthStore.getState().clearAuth();
  }

  if (!response.ok) {
    throw new ApiError(getFriendlyErrorMessage(response.status), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
