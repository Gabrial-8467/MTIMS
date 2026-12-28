import { Outlet } from 'react-router-dom';
import {
  Box,
  BarChart2,
  GitBranch,
  Users,
} from 'lucide-react';
import loginBackground from '../../assets/login-background.png';

const features = [
  { icon: Box, label: 'Real-time Stock Control' },
  { icon: BarChart2, label: 'Sales & Purchase Management' },
  { icon: GitBranch, label: 'Multi-Branch Support' },
  { icon: Users, label: 'Team & Role Management' },
];

export function AuthLayout() {
  return (
    <div
      style={{
        height: '100vh',
        width: '100%',
        display: 'flex',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#2e1065',
        backgroundImage: `url(${loginBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center bottom',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Left Marketing / Brand Panel */}
      <div
        style={{
          flex: '1 1 52%',
          padding: '1.75rem 3.5rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Top Brand Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #6d28d9, #4f46e5)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Box size={18} />
            </div>
            <span style={{ fontWeight: 700, fontSize: '1.15rem', color: '#111827' }}>
              Inventory <span style={{ color: '#6d28d9' }}>Pro</span>
            </span>
          </div>
          <span style={{ color: '#cbd5e1' }}>|</span>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 500,
              color: '#5b21b6',
              backgroundColor: '#ede9fe',
              padding: '0.3rem 0.75rem',
              borderRadius: '999px',
            }}
          >
            Inventory Management SaaS
          </span>
        </div>

        {/* Hero Copy + Features */}
        <div style={{ maxWidth: '520px', marginTop: '1.25rem' }}>
          <h1
            style={{
              margin: '0 0 0.85rem',
              fontSize: '2.6rem',
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: '#111827',
            }}
          >
            Powerful Inventory Management for{' '}
            <span style={{ color: '#6d28d9', position: 'relative', display: 'inline-block' }}>
              Your Business
              <svg
                viewBox="0 0 220 12"
                fill="none"
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: '-6px',
                  width: '100%',
                  height: '10px',
                }}
              >
                <path
                  d="M2 8C55 2 145 2 218 7"
                  stroke="#7c3aed"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p
            style={{
              margin: '0 0 1.4rem',
              fontSize: '1.05rem',
              lineHeight: 1.55,
              color: '#4b5563',
            }}
          >
            Manage stock, sales, purchases, and multi-branch operations — all in one simple and powerful platform.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}
                >
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '9px',
                      backgroundColor: '#ede9fe',
                      color: '#6d28d9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={17} />
                  </div>
                  <span
                    style={{
                      fontSize: '0.98rem',
                      fontWeight: 600,
                      color: '#1e1b4b',
                      textShadow:
                        '0 0 12px rgba(255, 255, 255, 0.95), 0 1px 4px rgba(255, 255, 255, 0.9)',
                    }}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mini Dashboard Preview removed */}
      </div>

      {/* Right Panel with Auth Card */}
      <div
        style={{
          flex: '1 1 48%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          position: 'relative',
        }}
      >

        <div
          style={{
            width: '100%',
            maxWidth: '430px',
            backgroundColor: '#ffffff',
            borderRadius: '22px',
            padding: '2.25rem 2.25rem 2rem',
            boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <Outlet />
        </div>
      </div>
    </div>
  );
}
