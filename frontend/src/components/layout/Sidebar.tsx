import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Building2,
  BarChart3,
  GitBranch,
  UserCheck,
  Settings,
  Store,
  ChevronDown,
  ChevronRight,
  Crown,
  ArrowRight,
  Check,
} from 'lucide-react';
import { PATHS } from '../../app/router/paths';
import { useTenantStore } from '../../stores/tenant.store';
import { useBranchStore } from '../../stores/branch.store';
import { getBranchesApi } from '../../modules/branches/api/branches.api';
import { getWarehousesApi } from '../../modules/warehouses/api/warehouses.api';

interface NavSubItem {
  label: string;
  to: string;
}

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  children?: NavSubItem[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', to: PATHS.APP.DASHBOARD, icon: LayoutDashboard },
  {
    label: 'Inventory',
    to: PATHS.APP.INVENTORY,
    icon: Package,
    children: [
      { label: 'Products', to: PATHS.APP.PRODUCTS },
      { label: 'Categories', to: PATHS.APP.CATEGORIES },
      { label: 'Stock Overview', to: PATHS.APP.INVENTORY },
      { label: 'Warehouses', to: PATHS.APP.WAREHOUSES },
      { label: 'Stock Transfers', to: PATHS.APP.STOCK_TRANSFERS },
      { label: 'Stock Adjustments', to: PATHS.APP.STOCK_ADJUSTMENTS },
    ],
  },
  {
    label: 'Sales',
    to: PATHS.APP.SALES,
    icon: ShoppingCart,
    children: [
      { label: 'POS (Checkout)', to: PATHS.POS.CHECKOUT },
      { label: 'Sales Orders', to: PATHS.APP.SALES },
    ],
  },
  { label: 'Purchases', to: PATHS.APP.PURCHASES, icon: Truck },
  { label: 'Customers', to: PATHS.APP.CUSTOMERS, icon: Users },
  { label: 'Suppliers', to: PATHS.APP.SUPPLIERS, icon: Building2 },
  {
    label: 'Reports',
    to: PATHS.APP.REPORTS,
    icon: BarChart3,
    children: [
      { label: 'Overview', to: PATHS.APP.REPORTS },
    ],
  },
  { label: 'Branches', to: PATHS.APP.BRANCHES, icon: GitBranch },
  { label: 'Team', to: PATHS.APP.EMPLOYEES, icon: UserCheck },
  { label: 'Settings', to: PATHS.APP.SETTINGS, icon: Settings },
];

export function Sidebar() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const tenants = useTenantStore((s) => s.tenants);
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const setActiveTenant = useTenantStore((s) => s.setActiveTenant);

  const branches = useBranchStore((s) => s.branches);
  const activeBranch = useBranchStore((s) => s.activeBranch);
  const setActiveBranch = useBranchStore((s) => s.setActiveBranch);
  const setBranches = useBranchStore((s) => s.setBranches);

  const { data: branchesData } = useQuery({
    queryKey: ['branches', activeTenant?.id],
    queryFn: getBranchesApi,
    enabled: Boolean(activeTenant?.id),
  });

  useEffect(() => {
    if (branchesData?.branches) {
      setBranches(
        branchesData.branches.map((b) => ({
          id: b.id,
          tenantId: activeTenant?.id ?? '',
          name: b.name,
          code: b.code,
          isDefault: b.isDefault,
        })),
      );
    }
  }, [branchesData?.branches, activeTenant?.id, setBranches]);

  const { data: warehousesData } = useQuery({
    queryKey: ['warehouses'],
    queryFn: getWarehousesApi,
    enabled: Boolean(activeTenant),
  });
  const warehouseCount = warehousesData?.warehouses.length ?? 0;

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const logoStorageKey = `mtims_business_logo_${activeTenant?.id ?? 'default'}`;
  const [logoUrl, setLogoUrl] = useState<string | null>(() => localStorage.getItem(logoStorageKey));

  useEffect(() => {
    setLogoUrl(localStorage.getItem(logoStorageKey));
    const onLogoUpdate = () => setLogoUrl(localStorage.getItem(logoStorageKey));
    window.addEventListener('mtims-logo-updated', onLogoUpdate);
    return () => window.removeEventListener('mtims-logo-updated', onLogoUpdate);
  }, [logoStorageKey]);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    Inventory: location.pathname.startsWith(PATHS.APP.PRODUCTS) ||
      location.pathname.startsWith(PATHS.APP.INVENTORY) ||
      location.pathname.startsWith(PATHS.APP.CATEGORIES) ||
      location.pathname.startsWith(PATHS.APP.WAREHOUSES),
  });

  const toggleMenu = (label: string) => {
    setOpenMenus((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <aside
      className="sidebar-scroll"
      style={{
        width: '245px',
        height: '100%',
        overflowY: 'auto',
        background: 'linear-gradient(180deg, #2e1065 0%, #1e1b4b 100%)',
        color: '#ffffff',
        padding: '1.25rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        flexShrink: 0,
      }}
    >
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', padding: '0 0.35rem' }}>
        <div
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Box size={17} color="#fff" />
        </div>
        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>
          Inventory <span style={{ color: '#c4b5fd' }}>Pro</span>
        </span>
      </div>

      {/* Tenant / Branch Selector */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => setSwitcherOpen((o) => !o)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '12px',
            padding: '0.65rem 0.75rem',
            cursor: 'pointer',
            color: '#ffffff',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {logoUrl ? (
                <img src={logoUrl} alt="Business Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Store size={16} color="#e0e7ff" />
              )}
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                {activeTenant?.name ?? 'Sunrise Mart'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'rgba(224, 231, 255, 0.72)' }}>
                {activeBranch?.name ?? 'Main Branch'}
              </div>
            </div>
          </div>
          <ChevronDown size={15} color="rgba(224, 231, 255, 0.8)" />
        </button>

        {switcherOpen && (tenants.length > 0 || branches.length > 0) && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              right: 0,
              backgroundColor: '#1e1b4b',
              border: '1px solid rgba(196, 181, 253, 0.22)',
              borderRadius: '12px',
              padding: '0.5rem',
              zIndex: 20,
              boxShadow: '0 16px 32px rgba(15, 23, 42, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            {tenants.length > 0 && (
              <div style={{ padding: '0.2rem 0.5rem', fontSize: '0.66rem', letterSpacing: '0.06em', color: '#a5b4fc', fontWeight: 700 }}>
                WORKSPACE
              </div>
            )}
            {tenants.map((t) => {
              const isSelected = activeTenant?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTenant(t);
                    setSwitcherOpen(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.45rem 0.6rem',
                    borderRadius: '8px',
                    border: isSelected ? '1px solid rgba(167, 139, 250, 0.45)' : '1px solid transparent',
                    background: isSelected ? 'rgba(124, 58, 237, 0.35)' : 'transparent',
                    color: isSelected ? '#ffffff' : '#e2e8f0',
                    fontSize: '0.8rem',
                    fontWeight: isSelected ? 600 : 500,
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
                  {isSelected && <Check size={14} color="#c4b5fd" />}
                </button>
              );
            })}

            {branches.length > 0 && (!activeTenant?.role || activeTenant.role.toLowerCase() === 'owner') && (
              <>
                <div style={{ height: '1px', backgroundColor: 'rgba(255, 255, 255, 0.1)', margin: '0.25rem 0' }} />
                <div style={{ padding: '0.2rem 0.5rem', fontSize: '0.66rem', letterSpacing: '0.06em', color: '#a5b4fc', fontWeight: 700 }}>
                  BRANCH
                </div>
                {branches.map((b) => {
                  const isSelected = activeBranch?.id === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setActiveBranch(b);
                        setSwitcherOpen(false);
                        queryClient.invalidateQueries();
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.45rem 0.6rem',
                        borderRadius: '8px',
                        border: isSelected ? '1px solid rgba(167, 139, 250, 0.45)' : '1px solid transparent',
                        background: isSelected ? 'rgba(124, 58, 237, 0.35)' : 'transparent',
                        color: isSelected ? '#ffffff' : '#e2e8f0',
                        fontSize: '0.8rem',
                        fontWeight: isSelected ? 600 : 500,
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <GitBranch size={13} color="#c4b5fd" />
                        {b.name}
                      </span>
                      {isSelected && <Check size={14} color="#c4b5fd" />}
                    </button>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', flex: 1 }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const hasChildren = Boolean(item.children?.length);
          const isOpen = Boolean(openMenus[item.label]);
          const childActive = item.children?.some((c) => location.pathname.startsWith(c.to));
          const active = location.pathname.startsWith(item.to) || Boolean(childActive);

          if (hasChildren) {
            return (
              <div key={item.label}>
                <button
                  type="button"
                  className="sidebar-link"
                  onClick={() => toggleMenu(item.label)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '10px',
                    border: 'none',
                    fontSize: '0.88rem',
                    fontWeight: active ? 600 : 400,
                    background: active ? 'rgba(124, 58, 237, 0.3)' : 'transparent',
                    color: active ? '#ffffff' : 'rgba(224, 231, 255, 0.82)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                    <Icon size={17} />
                    {item.label}
                  </span>
                  {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} opacity={0.7} />}
                </button>

                {isOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', paddingLeft: '2.1rem', marginTop: '0.2rem' }}>
                    {item.children!
                      .filter((child) => !(child.to === PATHS.APP.STOCK_TRANSFERS && warehouseCount <= 1))
                      .map((child) => {
                      const subActive = location.pathname === child.to;
                      return (
                        <Link
                          key={child.to}
                          to={child.to}
                          style={{
                            padding: '0.4rem 0.65rem',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            color: subActive ? '#ffffff' : 'rgba(224, 231, 255, 0.72)',
                            backgroundColor: subActive ? 'rgba(124, 58, 237, 0.45)' : 'transparent',
                            fontWeight: subActive ? 600 : 400,
                          }}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.to}
              to={item.to}
              className="sidebar-link"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.7rem',
                padding: '0.6rem 0.85rem',
                borderRadius: '10px',
                fontSize: '0.88rem',
                fontWeight: active ? 600 : 400,
                background: active
                  ? 'linear-gradient(90deg, #7c3aed, #6d28d9)'
                  : 'transparent',
                color: active ? '#ffffff' : 'rgba(224, 231, 255, 0.82)',
                boxShadow: active ? '0 4px 12px rgba(109, 40, 217, 0.35)' : 'none',
              }}
            >
              <Icon size={17} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Subscription Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.45), rgba(76, 29, 149, 0.65))',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: '14px',
          padding: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.88rem' }}>
          <Crown size={16} color="#fbbf24" />
          Pro Plan
        </div>
        <div style={{ fontSize: '0.74rem', color: 'rgba(224, 231, 255, 0.8)', margin: '0.25rem 0 0.75rem' }}>
          Valid till Mar 31, 2026
        </div>
        <Link
          to={PATHS.APP.SUBSCRIPTION}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.35rem',
            backgroundColor: '#ffffff',
            color: '#4c1d95',
            padding: '0.48rem 0.75rem',
            borderRadius: '8px',
            fontSize: '0.78rem',
            fontWeight: 600,
          }}
        >
          Manage Subscription <ArrowRight size={13} />
        </Link>
      </div>
    </aside>
  );
}
