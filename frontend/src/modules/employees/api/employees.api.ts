import { apiRequest } from '../../../lib/api-client';

export interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  role: string;
  email: string | null;
  phone: string | null;
  status: 'Active' | 'On Leave' | 'Inactive';
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeeInput {
  name: string;
  employeeCode?: string;
  role?: string;
  email?: string;
  phone?: string;
  password?: string;
  status?: 'Active' | 'On Leave' | 'Inactive';
}

export async function getEmployeesApi(): Promise<{ employees: Employee[] }> {
  return apiRequest<{ employees: Employee[] }>('/employees');
}

export async function createEmployeeApi(input: CreateEmployeeInput): Promise<{ employee: Employee }> {
  return apiRequest<{ employee: Employee }>('/employees', {
    method: 'POST',
    body: input,
  });
}

export async function updateEmployeeApi(
  id: string,
  input: Partial<CreateEmployeeInput>,
): Promise<{ employee: Employee }> {
  return apiRequest<{ employee: Employee }>(`/employees/${id}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function deleteEmployeeApi(id: string): Promise<void> {
  await apiRequest(`/employees/${id}`, { method: 'DELETE' });
}
