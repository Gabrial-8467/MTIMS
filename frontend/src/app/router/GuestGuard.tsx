import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth.store';
import { useTenantStore } from '../../stores/tenant.store';
import { PATHS } from './paths';

export function GuestGuard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const activeTenant = useTenantStore((s) => s.activeTenant);

  if (!isInitialized) {
    return null;
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={activeTenant ? PATHS.APP.DASHBOARD : PATHS.ONBOARDING}
        replace
      />
    );
  }

  return <Outlet />;
}
