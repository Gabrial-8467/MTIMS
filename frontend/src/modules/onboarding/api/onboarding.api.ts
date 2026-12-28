import { apiRequest } from '../../../lib/api-client';
import type { TenantSummary } from '../../../stores/tenant.store';
import type { BranchSummary } from '../../../stores/branch.store';

export interface OnboardingPayload {
  businessName: string;
  businessType: string;
  businessModel: 'single' | 'multi';
  country: string;
  timeZone: string;
  branchName: string;
  branchCode: string;
  currency: string;
  plan: 'trial' | 'starter' | 'growth';
}

export interface OnboardingResponse {
  tenant: TenantSummary;
  branch: BranchSummary | null;
}

export function completeOnboardingApi(payload: OnboardingPayload) {
  return apiRequest<OnboardingResponse>('/onboarding', {
    method: 'POST',
    body: payload,
  });
}

export function getOnboardingStatusApi() {
  return apiRequest<{
    completed: boolean;
    tenant: TenantSummary | null;
    branch: BranchSummary | null;
  }>('/onboarding/status', {
    method: 'GET',
  });
}
