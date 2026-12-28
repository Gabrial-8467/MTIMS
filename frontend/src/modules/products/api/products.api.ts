import { apiRequest } from '../../../lib/api-client';
import type { Product, ProductInput } from '../types/product.types';

export function getProductsApi(search?: string) {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return apiRequest<{ products: Product[] }>(`/products${query}`, {
    method: 'GET',
  });
}

export function createProductApi(payload: ProductInput) {
  return apiRequest<{ product: Product }>('/products', {
    method: 'POST',
    body: payload,
  });
}

export function updateProductApi(id: string, payload: Partial<ProductInput>) {
  return apiRequest<{ product: Product }>(`/products/${id}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteProductApi(id: string) {
  return apiRequest<void>(`/products/${id}`, {
    method: 'DELETE',
  });
}

export function bulkImportProductsApi(products: ProductInput[]) {
  return apiRequest<{ count: number }>('/products/bulk', {
    method: 'POST',
    body: { products },
  });
}
