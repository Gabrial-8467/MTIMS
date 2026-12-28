import { apiRequest } from '../../../lib/api-client';

export interface Category {
  id: string;
  tenantId: string;
  name: string;
  _count?: { products: number };
}

export function getCategoriesApi() {
  return apiRequest<{ categories: Category[] }>('/categories', {
    method: 'GET',
  });
}

export function createCategoryApi(name: string) {
  return apiRequest<{ category: Category }>('/categories', {
    method: 'POST',
    body: { name },
  });
}

export function updateCategoryApi(id: string, name: string) {
  return apiRequest<{ message: string }>(`/categories/${id}`, {
    method: 'PATCH',
    body: { name },
  });
}

export function deleteCategoryApi(id: string) {
  return apiRequest<void>(`/categories/${id}`, {
    method: 'DELETE',
  });
}

export function bulkImportCategoriesApi(categories: Array<{ name: string }>) {
  return apiRequest<{ count: number }>('/categories/bulk', {
    method: 'POST',
    body: { categories },
  });
}
