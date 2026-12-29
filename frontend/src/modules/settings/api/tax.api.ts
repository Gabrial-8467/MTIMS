import { apiRequest } from '../../../lib/api-client';

export interface TaxSetting {
  id: string;
  registrationType: string;
  taxId: string | null;
  legalName: string | null;
  registeredAddress: string | null;
  defaultTaxRateId: string | null;
  taxCalculation: 'exclusive' | 'inclusive';
  enableTaxOnSales: boolean;
  enableTaxOnPurchases: boolean;
}

export interface TaxRate {
  id: string;
  name: string;
  rate: number;
  type: string;
  isActive: boolean;
}

export async function getTaxConfigApi(): Promise<{
  setting: TaxSetting | null;
  rates: TaxRate[];
  registrationTypes: string[];
  taxCalculations: Array<{ value: 'exclusive' | 'inclusive'; label: string }>;
}> {
  return apiRequest<{
    setting: TaxSetting | null;
    rates: TaxRate[];
    registrationTypes: string[];
    taxCalculations: Array<{ value: 'exclusive' | 'inclusive'; label: string }>;
  }>('/tax');
}

export async function saveTaxSettingApi(
  input: Partial<Omit<TaxSetting, 'id'>>,
): Promise<{ setting: TaxSetting }> {
  return apiRequest<{ setting: TaxSetting }>('/tax/settings', {
    method: 'PUT',
    body: input,
  });
}

export async function createTaxRateApi(input: {
  name: string;
  rate: number;
  type?: string;
  isActive?: boolean;
}): Promise<{ rate: TaxRate }> {
  return apiRequest<{ rate: TaxRate }>('/tax/rates', {
    method: 'POST',
    body: input,
  });
}

export async function deleteTaxRateApi(id: string): Promise<void> {
  await apiRequest(`/tax/rates/${id}`, { method: 'DELETE' });
}
