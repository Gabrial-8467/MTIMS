import { apiRequest } from '../../../lib/api-client';

export interface StockAdjustment {
  id: string;
  reference: string;
  productId: string;
  product: { id: string; name: string; sku: string; unit: string; stock: number };
  type: 'increase' | 'decrease';
  quantity: number;
  reason: string;
  notes: string | null;
  createdAt: string;
}

export interface CreateAdjustmentInput {
  productId: string;
  type: 'increase' | 'decrease';
  quantity: number;
  reason: string;
  notes?: string;
}

export function getAdjustmentsApi() {
  return apiRequest<{ adjustments: StockAdjustment[] }>('/stock-adjustments', {
    method: 'GET',
  });
}

export function createAdjustmentApi(payload: CreateAdjustmentInput) {
  return apiRequest<{ adjustment: StockAdjustment }>('/stock-adjustments', {
    method: 'POST',
    body: payload,
  });
}
