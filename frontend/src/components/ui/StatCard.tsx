import type { LucideIcon } from 'lucide-react';

export interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  iconBg?: string;
  iconColor?: string;
  subColor?: string;
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  iconBg = '#f5f3ff',
  iconColor = '#6d28d9',
  subColor,
}: StatCardProps) {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        border: '1px solid #eef2ff',
        padding: '1rem 1.15rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: '0.9rem',
        boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)',
      }}
    >
      <div
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          backgroundColor: iconBg,
          color: iconColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={20} />
      </div>
      <div>
        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#6b7280' }}>{label}</div>
        <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#111827', marginTop: '0.2rem' }}>
          {value}
        </div>
        {sub && (
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: subColor ?? iconColor, marginTop: '0.15rem' }}>
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}
