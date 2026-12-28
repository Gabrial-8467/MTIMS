import { Outlet } from 'react-router-dom';
import { Sidebar } from '../../components/layout/Sidebar';

export function DashboardLayout() {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: '#f4f3ff' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '1.5rem 2rem', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}
