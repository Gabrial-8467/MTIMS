import { apiRequest } from '../../../lib/api-client';

export interface Role {
  id: string;
  name: string;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoleInput {
  name: string;
  permissions: string[];
}

export async function getRolesApi(): Promise<{ roles: Role[] }> {
  return apiRequest<{ roles: Role[] }>('/roles');
}

export async function createRoleApi(input: CreateRoleInput): Promise<{ role: Role }> {
  return apiRequest<{ role: Role }>('/roles', {
    method: 'POST',
    body: input,
  });
}

export async function updateRoleApi(
  id: string,
  input: Partial<CreateRoleInput>,
): Promise<{ role: Role }> {
  return apiRequest<{ role: Role }>(`/roles/${id}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function deleteRoleApi(id: string): Promise<void> {
  await apiRequest(`/roles/${id}`, { method: 'DELETE' });
}
