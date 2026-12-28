import { apiRequest } from '../../../lib/api-client';

export interface SaleItem {
  id: string;
  productId: string;
  product: { id: string; name: string; sku: string; unit: string };
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Sale {
  id: string;
  reference: string;
  customerName: string;
  totalAmount: number;
  status: 'completed' | 'pending' | 'cancelled';
  notes: string | null;
  createdAt: string;
  items: SaleItem[];
}

export interface CreateSaleInput {
  customerName: string;
  productId: string;
  quantity: number;
  notes?: string;
}

export function getSalesApi() {
  return apiRequest<{ sales: Sale[] }>('/sales', {
    method: 'GET',
  });
}

export function createSaleApi(payload: CreateSaleInput) {
  return apiRequest<{ sale: Sale }>('/sales', {
    method: 'POST',
    body: payload,
  });
}

export function deleteSaleApi(id: string) {
  return apiRequest<void>(`/sales/${id}`, {
    method: 'DELETE',
  });
}
