import { apiRequest } from '../../../lib/api-client';

export interface PurchaseItem {
  id: string;
  productId: string;
  quantity: number;
  unitCost: number;
  taxRate: number;
  totalCost: number;
  product: {
    id: string;
    name: string;
    sku: string;
  };
}

export interface Purchase {
  id: string;
  reference: string;
  invoiceNo: string | null;
  supplierName: string;
  purchaseDate: string;
  expectedDelivery: string | null;
  paymentTerm: string;
  totalAmount: number;
  status: 'received' | 'pending' | 'cancelled';
  notes: string | null;
  createdAt: string;
  items: PurchaseItem[];
}

export interface CreatePurchaseInput {
  reference?: string;
  invoiceNo?: string;
  supplierName?: string;
  purchaseDate?: string;
  expectedDelivery?: string;
  paymentTerm?: string;
  notes?: string;
  status?: 'received' | 'pending' | 'cancelled';
  items: Array<{
    productId: string;
    quantity: number;
    unitCost?: number;
    taxRate?: number;
  }>;
}

export async function getPurchasesApi(): Promise<{ purchases: Purchase[] }> {
  return apiRequest<{ purchases: Purchase[] }>('/purchases');
}

export async function createPurchaseApi(input: CreatePurchaseInput): Promise<{ purchase: Purchase }> {
  return apiRequest<{ purchase: Purchase }>('/purchases', {
    method: 'POST',
    body: input,
  });
}

export async function updatePurchaseApi(
  id: string,
  input: Partial<CreatePurchaseInput>,
): Promise<{ purchase: Purchase }> {
  return apiRequest<{ purchase: Purchase }>(`/purchases/${id}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function deletePurchaseApi(id: string): Promise<void> {
  await apiRequest(`/purchases/${id}`, { method: 'DELETE' });
}
