import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { PATHS } from './paths';
import { AuthGuard } from './AuthGuard';
import { GuestGuard } from './GuestGuard';
import { TenantGuard } from './TenantGuard';
import { BranchGuard } from './BranchGuard';
import { useTenantStore } from '../../stores/tenant.store';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoginPage } from '../../modules/auth/pages/LoginPage';
import { RegisterPage } from '../../modules/auth/pages/RegisterPage';
import { OnboardingPage } from '../../modules/onboarding/pages/OnboardingPage';
import { DashboardPage } from '../../modules/dashboard/pages/DashboardPage';
import { ProductsPage } from '../../modules/products/pages/ProductsPage';
import { CategoriesPage } from '../../modules/categories/pages/CategoriesPage';
import { InventoryPage } from '../../modules/inventory/pages/InventoryPage';
import { WarehousesPage } from '../../modules/warehouses/pages/WarehousesPage';
import { StockTransfersPage } from '../../modules/stock-transfers/pages/StockTransfersPage';
import { StockAdjustmentsPage } from '../../modules/stock-adjustments/pages/StockAdjustmentsPage';
import { SalesPage } from '../../modules/sales/pages/SalesPage';
import { PurchasesPage } from '../../modules/purchases/pages/PurchasesPage';
import { CustomersPage } from '../../modules/customers/pages/CustomersPage';
import { SuppliersPage } from '../../modules/suppliers/pages/SuppliersPage';
import { ReportsPage } from '../../modules/reports/pages/ReportsPage';
import { BranchesPage } from '../../modules/branches/pages/BranchesPage';
import { EmployeesPage } from '../../modules/employees/pages/EmployeesPage';
import { SettingsPage } from '../../modules/settings/pages/SettingsPage';
import { SubscriptionPage } from '../../modules/subscription/pages/SubscriptionPage';
import { PosCheckoutPage } from '../../modules/pos/pages/PosCheckoutPage';

function ComingSoon({ title }: { title: string }) {
  return (
    <div>
      <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem' }}>{title}</h1>
      <p style={{ color: 'var(--text-secondary)' }}>Module ready for implementation.</p>
    </div>
  );
}

function OnboardingOnlyGuard() {
  const activeTenant = useTenantStore((s) => s.activeTenant);
  if (activeTenant) {
    return <Navigate to={PATHS.APP.DASHBOARD} replace />;
  }
  return <Outlet />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<GuestGuard />}>
        <Route element={<AuthLayout />}>
          <Route path={PATHS.LOGIN} element={<LoginPage />} />
          <Route path={PATHS.REGISTER} element={<RegisterPage />} />
          <Route path={PATHS.FORGOT_PASSWORD} element={<ComingSoon title="Forgot Password" />} />
          <Route path={PATHS.VERIFY_EMAIL} element={<ComingSoon title="Verify Email" />} />
        </Route>
      </Route>

      <Route element={<AuthGuard />}>
        <Route element={<OnboardingOnlyGuard />}>
          <Route path={PATHS.ONBOARDING} element={<OnboardingPage />} />
        </Route>

        <Route element={<TenantGuard />}>
          <Route element={<BranchGuard />}>
            <Route path={PATHS.APP.ROOT} element={<DashboardLayout />}>
              <Route index element={<Navigate to={PATHS.APP.DASHBOARD} replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="warehouses" element={<WarehousesPage />} />
              <Route path="stock-transfers" element={<StockTransfersPage />} />
              <Route path="stock-adjustments" element={<StockAdjustmentsPage />} />
              <Route path="sales" element={<SalesPage />} />
              <Route path="purchases" element={<PurchasesPage />} />
              <Route path="suppliers" element={<SuppliersPage />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="returns" element={<ComingSoon title="Returns" />} />
              <Route path="employees" element={<EmployeesPage />} />
              <Route path="roles" element={<ComingSoon title="Roles" />} />
              <Route path="branches" element={<BranchesPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="subscription" element={<SubscriptionPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route path={PATHS.POS.ROOT} element={<DashboardLayout />}>
              <Route index element={<Navigate to={PATHS.POS.CHECKOUT} replace />} />
              <Route path="checkout" element={<PosCheckoutPage />} />
              <Route path="orders" element={<ComingSoon title="POS Orders" />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={PATHS.LOGIN} replace />} />
    </Routes>
  );
}
