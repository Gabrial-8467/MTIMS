import { useEffect, type ReactNode } from 'react';
import { refreshApi, type AuthResponse } from '../../modules/auth/api/auth.api';
import { getOnboardingStatusApi } from '../../modules/onboarding/api/onboarding.api';
import { useAuthStore } from '../../stores/auth.store';
import { useTenantStore } from '../../stores/tenant.store';
import { useBranchStore } from '../../stores/branch.store';

let inflightRefresh: Promise<AuthResponse> | null = null;

function refreshOnce(): Promise<AuthResponse> {
  if (!inflightRefresh) {
    inflightRefresh = refreshApi().finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const setAuth = useAuthStore((s) => s.setAuth);
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const setTenants = useTenantStore((s) => s.setTenants);
  const setActiveTenant = useTenantStore((s) => s.setActiveTenant);
  const setBranches = useBranchStore((s) => s.setBranches);
  const setActiveBranch = useBranchStore((s) => s.setActiveBranch);

  useEffect(() => {
    let active = true;
    refreshOnce()
      .then(async (data) => {
        if (!active) return;
        // Set token in store without marking initialized yet
        useAuthStore.setState({ user: data.user, accessToken: data.accessToken, isAuthenticated: true });
        try {
          const status = await getOnboardingStatusApi();
          if (!active) return;
          if (status.tenant) {
            setTenants([status.tenant]);
            setActiveTenant(status.tenant);
          }
          if (status.branch) {
            if (useBranchStore.getState().branches.length === 0) {
              setBranches([status.branch]);
            }
            if (!useBranchStore.getState().activeBranch) {
              setActiveBranch(status.branch);
            }
          }
        } catch {
          // ignore if onboarding status not available
        } finally {
          if (active) setInitialized();
        }
      })
      .catch(() => {
        if (active) setInitialized();
      });
    return () => {
      active = false;
    };
  }, [setAuth, setInitialized, setTenants, setActiveTenant, setBranches, setActiveBranch]);

  return <>{children}</>;
}
