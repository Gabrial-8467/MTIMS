import { apiRequest } from '../../../lib/api-client';

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerInput {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export async function getCustomersApi(): Promise<{ customers: Customer[] }> {
  return apiRequest<{ customers: Customer[] }>('/customers');
}

export async function createCustomerApi(input: CreateCustomerInput): Promise<{ customer: Customer }> {
  return apiRequest<{ customer: Customer }>('/customers', {
    method: 'POST',
    body: input,
  });
}

export async function updateCustomerApi(
  id: string,
  input: Partial<CreateCustomerInput>,
): Promise<{ customer: Customer }> {
  return apiRequest<{ customer: Customer }>(`/customers/${id}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function deleteCustomerApi(id: string): Promise<void> {
  await apiRequest(`/customers/${id}`, { method: 'DELETE' });
}
