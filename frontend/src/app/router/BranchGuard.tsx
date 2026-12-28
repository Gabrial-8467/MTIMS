import { Navigate, Outlet } from 'react-router-dom';
import { useBranchStore } from '../../stores/branch.store';
import { PATHS } from './paths';

export function BranchGuard() {
  const activeBranch = useBranchStore((s) => s.activeBranch);

  if (!activeBranch) {
    return <Navigate to={PATHS.ONBOARDING} replace />;
  }

  return <Outlet />;
}
