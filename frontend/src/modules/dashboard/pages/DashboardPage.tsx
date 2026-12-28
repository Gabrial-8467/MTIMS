import { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Box,
  ShoppingCart,
  Truck,
  Layers,
  Info,
  Trophy,
  Clock,
  ArrowRight,
  ArrowUp,
  Store,
  Headphones,
  Speaker,
  Watch,
  Plug,
  Cable,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const salesOverviewData = [
  { date: 'Mar 1', sales: 5200, purchases: 3800 },
  { date: 'Mar 5', sales: 10800, purchases: 7200 },
  { date: 'Mar 9', sales: 12100, purchases: 8900 },
  { date: 'Mar 13', sales: 12400, purchases: 9500 },
  { date: 'Mar 17', sales: 18200, purchases: 12100 },
  { date: 'Mar 21', sales: 13200, purchases: 10400 },
  { date: 'Mar 25', sales: 19400, purchases: 14200 },
  { date: 'Mar 30', sales: 24560, purchases: 18920 },
];

const kpis = [
  {
    label: 'Total Stock Value',
    value: '$98,430',
    change: '+12.5%',
    icon: Box,
    iconBg: '#ede9fe',
    iconColor: '#6d28d9',
  },
  {
    label: 'Total Sales',
    value: '$24,560',
    change: '+8.4%',
    icon: ShoppingCart,
    iconBg: '#dcfce7',
    iconColor: '#16a34a',
  },
  {
    label: 'Total Purchases',
    value: '$18,920',
    change: '+15.2%',
    icon: Truck,
    iconBg: '#ffedd5',
    iconColor: '#ea580c',
  },
  {
    label: 'Total Products',
    value: '1,248',
    change: '+4.3%',
    icon: Layers,
    iconBg: '#dbeafe',
    iconColor: '#2563eb',
  },
];

const topProducts = [
  { name: 'Wireless Headphones', qty: 142, revenue: '$4,260', icon: Headphones },
  { name: 'Bluetooth Speaker', qty: 96, revenue: '$2,880', icon: Speaker },
  { name: 'Smart Watch', qty: 78, revenue: '$2,730', icon: Watch },
  { name: 'Phone Charger', qty: 64, revenue: '$1,280', icon: Plug },
  { name: 'USB Cable', qty: 60, revenue: '$960', icon: Cable },
];

const recentTransactions = [
  { date: 'Mar 30, 2026', type: 'Sale' as const, ref: 'SAL-00842', party: 'Walk-in Customer', amount: '$320.00' },
  { date: 'Mar 30, 2026', type: 'Purchase' as const, ref: 'PUR-00418', party: 'Tech Supplies Ltd.', amount: '$1,240.00' },
  { date: 'Mar 29, 2026', type: 'Sale' as const, ref: 'SAL-00841', party: 'Michael Carter', amount: '$560.00' },
  { date: 'Mar 29, 2026', type: 'Purchase' as const, ref: 'PUR-00417', party: 'Global Electronics', amount: '$2,100.00' },
  { date: 'Mar 28, 2026', type: 'Sale' as const, ref: 'SAL-00840', party: 'Emily Davis', amount: '$430.00' },
];

export function DashboardPage() {
  const [chartTab, setChartTab] = useState<'sales' | 'purchases'>('sales');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <PageHeader page="Dashboard" />

      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Dashboard
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>

        <button
          type="button"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: '#ffffff',
            border: '1px solid #e5e7eb',
            borderRadius: '10px',
            padding: '0.5rem 0.85rem',
            fontSize: '0.84rem',
            fontWeight: 500,
            color: '#374151',
            cursor: 'pointer',
          }}
        >
          <Calendar size={15} color="#6b7280" />
          Last 30 Days
          <ChevronDown size={14} color="#6b7280" />
        </button>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '1.15rem 1.25rem',
                border: '1px solid #eef2ff',
                boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.9rem',
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: kpi.iconBg,
                  color: kpi.iconColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 500 }}>
                  {kpi.label}
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#111827', margin: '0.2rem 0' }}>
                  {kpi.value}
                </div>
                <div style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <span style={{ color: '#16a34a', fontWeight: 600, display: 'inline-flex', alignItems: 'center' }}>
                    <ArrowUp size={12} /> {kpi.change}
                  </span>
                  <span style={{ color: '#6b7280' }}>vs. previous 30 days</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: Sales Overview + Stock Status */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.65fr 1fr', gap: '1rem' }}>
        {/* Sales Overview */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '1.25rem 1.4rem',
            border: '1px solid #eef2ff',
            boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '1rem', color: '#111827' }}>
              <Store size={16} color="#6d28d9" /> Sales Overview <Info size={14} color="#9ca3af" />
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: '#f3f4f6', padding: '0.2rem', borderRadius: '8px' }}>
              <button
                type="button"
                onClick={() => setChartTab('sales')}
                style={{
                  padding: '0.35rem 0.85rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: chartTab === 'sales' ? '#6d28d9' : 'transparent',
                  color: chartTab === 'sales' ? '#ffffff' : '#4b5563',
                }}
              >
                Sales
              </button>
              <button
                type="button"
                onClick={() => setChartTab('purchases')}
                style={{
                  padding: '0.35rem 0.85rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: chartTab === 'purchases' ? '#6d28d9' : 'transparent',
                  color: chartTab === 'purchases' ? '#ffffff' : '#4b5563',
                }}
              >
                Purchases
              </button>
            </div>
          </div>

          <div style={{ width: '100%', height: '195px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesOverviewData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => (v === 0 ? '0' : `${Math.round(v / 1000)}K`)}
                  domain={[0, 25000]}
                  ticks={[0, 5000, 10000, 15000, 20000, 25000]}
                />
                <Tooltip
                  formatter={(value) => [`$${Number(value).toLocaleString()}`, chartTab === 'sales' ? 'Sales' : 'Purchases']}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '0.82rem' }}
                />
                <Area
                  type="monotone"
                  dataKey={chartTab}
                  stroke="#6d28d9"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                  dot={{ r: 4, fill: '#ffffff', stroke: '#6d28d9', strokeWidth: 2.5 }}
                  activeDot={{ r: 6, fill: '#6d28d9', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Status */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '1.25rem 1.4rem',
            border: '1px solid #eef2ff',
            boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '1rem', color: '#111827', marginBottom: '1.1rem' }}>
            <Store size={16} color="#6d28d9" /> Stock Status <Info size={14} color="#9ca3af" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ position: 'relative', width: '130px', height: '130px', flexShrink: 0 }}>
              <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="60" cy="60" r="46" fill="none" stroke="#22c55e" strokeWidth="16" strokeDasharray="236 289" />
                <circle cx="60" cy="60" r="46" fill="none" stroke="#f59e0b" strokeWidth="16" strokeDasharray="39 289" strokeDashoffset="-236" />
                <circle cx="60" cy="60" r="46" fill="none" stroke="#ef4444" strokeWidth="16" strokeDasharray="14 289" strokeDashoffset="-275" />
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#111827' }}>1,248</div>
                <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>Products</div>
              </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.84rem' }}>
              {[
                { label: 'In Stock', count: '1,020', pct: '81.7%', color: '#22c55e' },
                { label: 'Low Stock', count: '168', pct: '13.5%', color: '#f59e0b' },
                { label: 'Out of Stock', count: '60', pct: '4.8%', color: '#ef4444' },
              ].map((s) => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '999px', backgroundColor: s.color }} />
                    <span style={{ color: '#374151', fontWeight: 500 }}>{s.label}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.65rem' }}>
                    <strong style={{ color: '#111827' }}>{s.count}</strong>
                    <span style={{ color: '#6b7280', width: '40px', textAlign: 'right' }}>{s.pct}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Selling Products + Recent Transactions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.25fr', gap: '1rem' }}>
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '1.25rem 1.4rem',
            border: '1px solid #eef2ff',
            boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem', color: '#111827', marginBottom: '0.9rem' }}>
            <Trophy size={16} color="#6d28d9" />
            Top Selling Products
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ color: '#6b7280', textAlign: 'left', borderBottom: '1px solid #f1f5f9' }}>
                <th style={{ padding: '0.5rem 0', fontWeight: 500 }}>Product</th>
                <th style={{ padding: '0.5rem 0', fontWeight: 500 }}>Sold Qty</th>
                <th style={{ padding: '0.5rem 0', fontWeight: 500, textAlign: 'right' }}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((p) => {
                const ProductIcon = p.icon;
                return (
                  <tr key={p.name} style={{ borderBottom: '1px solid #f8fafc' }}>
                    <td style={{ padding: '0.65rem 0', fontWeight: 500, color: '#111827' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <div style={{ width: '26px', height: '26px', borderRadius: '6px', backgroundColor: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4b5563' }}>
                          <ProductIcon size={14} />
                        </div>
                        {p.name}
                      </div>
                    </td>
                    <td style={{ padding: '0.65rem 0', color: '#374151' }}>{p.qty}</td>
                    <td style={{ padding: '0.65rem 0', fontWeight: 600, color: '#111827', textAlign: 'right' }}>{p.revenue}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '1.25rem 1.4rem',
            border: '1px solid #eef2ff',
            boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem', color: '#111827' }}>
              <Clock size={16} color="#6d28d9" />
              Recent Transactions
            </div>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#6d28d9', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', cursor: 'pointer' }}>
              View All <ArrowRight size={13} />
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ color: '#6b7280', textAlign: 'left', borderBottom: '1px solid #f1f5f9' }}>
                <th style={{ padding: '0.5rem 0', fontWeight: 500 }}>Date</th>
                <th style={{ padding: '0.5rem 0', fontWeight: 500 }}>Type</th>
                <th style={{ padding: '0.5rem 0', fontWeight: 500 }}>Reference</th>
                <th style={{ padding: '0.5rem 0', fontWeight: 500 }}>Party</th>
                <th style={{ padding: '0.5rem 0', fontWeight: 500, textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.map((t) => (
                <tr key={t.ref} style={{ borderBottom: '1px solid #f8fafc' }}>
                  <td style={{ padding: '0.65rem 0', color: '#374151' }}>{t.date}</td>
                  <td style={{ padding: '0.65rem 0' }}>
                    <span
                      style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: t.type === 'Sale' ? '#dcfce7' : '#ede9fe',
                        color: t.type === 'Sale' ? '#15803d' : '#6d28d9',
                      }}
                    >
                      {t.type}
                    </span>
                  </td>
                  <td style={{ padding: '0.65rem 0', color: '#374151', fontWeight: 500 }}>{t.ref}</td>
                  <td style={{ padding: '0.65rem 0', color: '#374151' }}>{t.party}</td>
                  <td style={{ padding: '0.65rem 0', fontWeight: 600, color: '#111827', textAlign: 'right' }}>{t.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
