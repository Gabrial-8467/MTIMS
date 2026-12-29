import { apiRequest } from '../../../lib/api-client';

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupplierInput {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export async function getSuppliersApi(): Promise<{ suppliers: Supplier[] }> {
  return apiRequest<{ suppliers: Supplier[] }>('/suppliers');
}

export async function createSupplierApi(input: CreateSupplierInput): Promise<{ supplier: Supplier }> {
  return apiRequest<{ supplier: Supplier }>('/suppliers', {
    method: 'POST',
    body: input,
  });
}

export async function updateSupplierApi(
  id: string,
  input: Partial<CreateSupplierInput>,
): Promise<{ supplier: Supplier }> {
  return apiRequest<{ supplier: Supplier }>(`/suppliers/${id}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function deleteSupplierApi(id: string): Promise<void> {
  await apiRequest(`/suppliers/${id}`, { method: 'DELETE' });
}
