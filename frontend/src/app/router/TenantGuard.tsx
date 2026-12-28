import { Navigate, Outlet } from 'react-router-dom';
import { useTenantStore } from '../../stores/tenant.store';
import { PATHS } from './paths';

export function TenantGuard() {
  const activeTenant = useTenantStore((s) => s.activeTenant);

  if (!activeTenant) {
    return <Navigate to={PATHS.ONBOARDING} replace />;
  }

  return <Outlet />;
}
