import { create } from 'zustand';

export interface TenantSummary {
  id: string;
  name: string;
  slug: string;
  role: string;
  currency?: string;
}

interface TenantState {
  tenants: TenantSummary[];
  activeTenant: TenantSummary | null;
  setTenants: (tenants: TenantSummary[]) => void;
  setActiveTenant: (tenant: TenantSummary | null) => void;
  clearTenant: () => void;
}

export const useTenantStore = create<TenantState>((set) => ({
  tenants: [],
  activeTenant: null,
  setTenants: (tenants) => set({ tenants }),
  setActiveTenant: (activeTenant) => set({ activeTenant }),
  clearTenant: () => set({ tenants: [], activeTenant: null }),
}));
