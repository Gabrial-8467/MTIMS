import { Link, Outlet } from 'react-router-dom';
import { Box, ArrowLeft, Store } from 'lucide-react';
import { PATHS } from '../router/paths';
import { useBranchStore } from '../../stores/branch.store';
import { useTenantStore } from '../../stores/tenant.store';

export function PosLayout() {
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const activeBranch = useBranchStore((s) => s.activeBranch);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#f4f3ff' }}>
      <header
        style={{
          height: '58px',
          background: 'linear-gradient(90deg, #2e1065 0%, #1e1b4b 100%)',
          color: '#ffffff',
          padding: '0 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 4px 14px rgba(30, 27, 75, 0.2)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg, #7c3aed, #4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Box size={16} color="#fff" />
            </div>
            <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>
              Inventory <span style={{ color: '#c4b5fd' }}>POS</span>
            </span>
          </div>
          <span style={{ opacity: 0.35 }}>|</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', backgroundColor: 'rgba(255,255,255,0.12)', padding: '0.28rem 0.7rem', borderRadius: '999px' }}>
            <Store size={13} />
            {activeTenant?.name ?? 'Sunrise Mart'} — {activeBranch?.name ?? 'Main Branch'}
          </span>
        </div>

        <Link
          to={PATHS.APP.DASHBOARD}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.84rem',
            fontWeight: 600,
            color: '#ffffff',
            backgroundColor: 'rgba(255,255,255,0.14)',
            padding: '0.42rem 0.85rem',
            borderRadius: '8px',
          }}
        >
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>
      </header>
      <main style={{ flex: 1, padding: '1.25rem 1.5rem' }}>
        <Outlet />
      </main>
    </div>
  );
}
