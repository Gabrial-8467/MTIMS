import { apiRequest } from '../../../lib/api-client';
import type { Product } from '../../products/types/product.types';

export interface InventoryResponse {
  products: Product[];
  summary: {
    totalCount: number;
    inStockCount: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
}

export function getInventoryApi(search?: string) {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return apiRequest<InventoryResponse>(`/inventory${query}`, {
    method: 'GET',
  });
}

export function adjustStockApi(id: string, stock: number) {
  return apiRequest<{ product: Product }>(`/inventory/${id}/adjust`, {
    method: 'PATCH',
    body: { stock },
  });
}
