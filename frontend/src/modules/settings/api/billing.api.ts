import { apiRequest } from '../../../lib/api-client';

export interface Subscription {
  id: string;
  planName: string;
  billingCycle: string;
  status: string;
  amount: number;
  validTill: string;
  nextBillingDate: string;
  cardBrand: string | null;
  cardLast4: string | null;
  cardExpiry: string | null;
}

export interface BillingInvoice {
  id: string;
  invoiceNo: string;
  planName: string;
  billingCycle: string;
  amount: number;
  status: string;
  issuedAt: string;
}

export interface BillingOverview {
  subscription: Subscription;
  features: string[];
  limits: {
    products: number | null;
    users: number | null;
    branches: number | null;
  };
  usage: {
    products: number;
    users: number;
    branches: number;
  };
  invoices: BillingInvoice[];
}

export async function getBillingOverviewApi(): Promise<BillingOverview> {
  return apiRequest<BillingOverview>('/billing');
}

export async function updatePlanApi(input: {
  planName?: string;
  billingCycle?: string;
  status?: string;
  amount?: number;
}): Promise<{ subscription: Subscription }> {
  return apiRequest<{ subscription: Subscription }>('/billing/plan', {
    method: 'PATCH',
    body: input,
  });
}
