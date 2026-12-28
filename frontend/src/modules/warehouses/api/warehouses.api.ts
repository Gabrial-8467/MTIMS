import { apiRequest } from '../../../lib/api-client';

export interface WarehouseItem {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  location: string;
  capacity: number;
  isActive: boolean;
}

export interface WarehouseInput {
  name: string;
  code: string;
  location: string;
  capacity: number;
  isActive: boolean;
}

export function getWarehousesApi() {
  return apiRequest<{ warehouses: WarehouseItem[] }>('/warehouses', {
    method: 'GET',
  });
}

export function createWarehouseApi(payload: WarehouseInput) {
  return apiRequest<{ warehouse: WarehouseItem }>('/warehouses', {
    method: 'POST',
    body: payload,
  });
}

export function updateWarehouseApi(id: string, payload: Partial<WarehouseInput>) {
  return apiRequest<{ message: string }>(`/warehouses/${id}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteWarehouseApi(id: string) {
  return apiRequest<void>(`/warehouses/${id}`, {
    method: 'DELETE',
  });
}
