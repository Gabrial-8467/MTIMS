import { apiRequest } from '../../../lib/api-client';

export interface Branch {
  id: string;
  name: string;
  code: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBranchInput {
  name: string;
  code: string;
  isDefault?: boolean;
}

export async function getBranchesApi(): Promise<{ branches: Branch[] }> {
  return apiRequest<{ branches: Branch[] }>('/branches');
}

export async function createBranchApi(input: CreateBranchInput): Promise<{ branch: Branch }> {
  return apiRequest<{ branch: Branch }>('/branches', {
    method: 'POST',
    body: input,
  });
}

export async function updateBranchApi(
  id: string,
  input: Partial<CreateBranchInput>,
): Promise<{ branch: Branch }> {
  return apiRequest<{ branch: Branch }>(`/branches/${id}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function deleteBranchApi(id: string): Promise<void> {
  await apiRequest(`/branches/${id}`, { method: 'DELETE' });
}
