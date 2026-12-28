import { apiRequest } from '../../../lib/api-client';

export interface StockTransfer {
  id: string;
  reference: string;
  fromWarehouseId: string;
  fromWarehouse: { id: string; name: string; code: string };
  toWarehouseId: string;
  toWarehouse: { id: string; name: string; code: string };
  productId: string;
  product: { id: string; name: string; sku: string; unit: string };
  quantity: number;
  status: 'pending' | 'completed' | 'cancelled';
  notes: string | null;
  createdAt: string;
}

export interface CreateTransferInput {
  fromWarehouseId: string;
  toWarehouseId: string;
  productId: string;
  quantity: number;
  notes?: string;
}

export function getTransfersApi() {
  return apiRequest<{ transfers: StockTransfer[] }>('/stock-transfers', {
    method: 'GET',
  });
}

export function createTransferApi(payload: CreateTransferInput) {
  return apiRequest<{ transfer: StockTransfer }>('/stock-transfers', {
    method: 'POST',
    body: payload,
  });
}

export function updateTransferStatusApi(
  id: string,
  status: 'pending' | 'completed' | 'cancelled'
) {
  return apiRequest<{ message: string }>(`/stock-transfers/${id}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function deleteTransferApi(id: string) {
  return apiRequest<void>(`/stock-transfers/${id}`, {
    method: 'DELETE',
  });
}
