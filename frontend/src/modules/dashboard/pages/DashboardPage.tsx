import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  ShoppingCart,
  Truck,
  Layers,
  Trophy,
  Clock,
  ArrowRight,
  Package,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { PageHeader } from '../../../components/layout/PageHeader';
import { StatCard } from '../../../components/ui/StatCard';
import { getProductsApi } from '../../products/api/products.api';
import { getSalesApi } from '../../sales/api/sales.api';
import { getPurchasesApi } from '../../purchases/api/purchases.api';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';
import { PATHS } from '../../../app/router/paths';

type DateRange = 'all' | 'today' | '7d' | '30d';

export function DashboardPage() {
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [chartTab, setChartTab] = useState<'sales' | 'purchases'>('sales');

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProductsApi(),
  });
  const { data: salesData, isLoading: salesLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: getSalesApi,
  });
  const { data: purchasesData, isLoading: purchasesLoading } = useQuery({
    queryKey: ['purchases'],
    queryFn: getPurchasesApi,
  });

  const isLoading = productsLoading || salesLoading || purchasesLoading;
  const products = productsData?.products ?? [];
  const allSales = salesData?.sales ?? [];
  const allPurchases = purchasesData?.purchases ?? [];

  const inRange = (isoDate: string) => {
    if (dateRange === 'all') return true;
    const d = new Date(isoDate).getTime();
    if (dateRange === 'today') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      return d >= start.getTime();
    }
    const days = dateRange === '7d' ? 7 : 30;
    return d >= Date.now() - days * 24 * 60 * 60 * 1000;
  };

  const sales = allSales.filter((s) => inRange(s.createdAt));
  const purchases = allPurchases.filter((p) => inRange(p.createdAt));

  const totalStockValue = products.reduce((sum, p) => sum + p.costPrice * p.stock, 0);
  const totalSalesAmount = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalPurchasesAmount = purchases.reduce((sum, p) => sum + p.totalAmount, 0);

  // Stock Status Donut Data
  const inStockCount = products.filter((p) => p.stock > p.minStock).length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;
  const totalProd = products.length || 1;
  const stockStatusData = [
    { name: 'In Stock', value: inStockCount, color: '#22c55e', pct: ((inStockCount / totalProd) * 100).toFixed(1) },
    { name: 'Low Stock', value: lowStockCount, color: '#f97316', pct: ((lowStockCount / totalProd) * 100).toFixed(1) },
    { name: 'Out of Stock', value: outOfStockCount, color: '#ef4444', pct: ((outOfStockCount / totalProd) * 100).toFixed(1) },
  ];

  // Sales / Purchases Overview AreaChart
  const trendMap = new Map<string, { date: string; sales: number; purchases: number }>();
  for (const s of sales) {
    const key = new Date(s.createdAt).toISOString().slice(0, 10);
    const entry = trendMap.get(key) ?? { date: key, sales: 0, purchases: 0 };
    entry.sales += s.totalAmount;
    trendMap.set(key, entry);
  }
  for (const p of purchases) {
    const key = new Date(p.createdAt).toISOString().slice(0, 10);
    const entry = trendMap.get(key) ?? { date: key, sales: 0, purchases: 0 };
    entry.purchases += p.totalAmount;
    trendMap.set(key, entry);
  }
  const overviewData = [...trendMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  // Top Selling Products
  const productSalesMap = new Map<
    string,
    { id: string; name: string; qty: number; revenue: number }
  >();
  for (const s of sales) {
    for (const item of s.items ?? []) {
      const prev = productSalesMap.get(item.productId) ?? {
        id: item.productId,
        name: item.product?.name ?? 'Product',
        qty: 0,
        revenue: 0,
      };
      prev.qty += item.quantity;
      prev.revenue += item.totalPrice;
      productSalesMap.set(item.productId, prev);
    }
  }
  const topProducts = [...productSalesMap.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // Recent Transactions
  const recentTransactions = [
    ...sales.map((s) => ({
      id: `sale-${s.id}`,
      date: s.createdAt,
      type: 'Sale' as const,
      reference: s.reference,
      party: s.customerName,
      amount: s.totalAmount,
    })),
    ...purchases.map((p) => ({
      id: `po-${p.id}`,
      date: p.createdAt,
      type: 'Purchase' as const,
      reference: p.reference,
      party: p.supplierName,
      amount: p.totalAmount,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader section="Dashboard" page="Overview" />

      {/* Heading + Date Range */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Dashboard
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>

        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as DateRange)}
          className="input-field"
          style={{ width: '160px', fontWeight: 600, fontSize: '0.82rem' }}
        >
          <option value="today">Today</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="all">All Time</option>
        </select>
      </div>

      {/* 4 KPI StatCards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
        <StatCard
          label="Total Stock Value"
          value={isLoading ? '...' : formatCurrency(totalStockValue, currency)}
          sub={`${products.length} products`}
          icon={Box}
          iconBg="#ede9fe"
          iconColor="#6d28d9"
        />
        <StatCard
          label="Total Sales"
          value={isLoading ? '...' : formatCurrency(totalSalesAmount, currency)}
          sub={`${sales.length} orders`}
          icon={ShoppingCart}
          iconBg="#dcfce7"
          iconColor="#16a34a"
        />
        <StatCard
          label="Total Purchases"
          value={isLoading ? '...' : formatCurrency(totalPurchasesAmount, currency)}
          sub={`${purchases.length} POs`}
          icon={Truck}
          iconBg="#ffedd5"
          iconColor="#ea580c"
        />
        <StatCard
          label="Total Products"
          value={isLoading ? '...' : products.length}
          sub={`${inStockCount} in stock`}
          icon={Layers}
          iconBg="#dbeafe"
          iconColor="#2563eb"
        />
      </div>

      {/* Middle Row: Sales Overview (Left) + Stock Status Donut (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '1rem', alignItems: 'stretch' }}>
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #eef2ff',
            padding: '1.15rem',
            boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a' }}>
              {chartTab === 'sales' ? 'Sales Overview' : 'Purchases Overview'}
            </div>
            <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', padding: '0.2rem', borderRadius: '8px', gap: '0.2rem' }}>
              {(['sales', 'purchases'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setChartTab(t)}
                  style={{
                    padding: '0.3rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    textTransform: 'capitalize',
                    cursor: 'pointer',
                    backgroundColor: chartTab === t ? '#6d28d9' : 'transparent',
                    color: chartTab === t ? '#ffffff' : '#64748b',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {overviewData.length === 0 ? (
            <div style={{ flex: 1, minHeight: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.84rem' }}>
              No {chartTab} in this period yet.
            </div>
          ) : (
            <div style={{ width: '100%', height: '230px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={overviewData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip formatter={(val) => formatCurrency(Number(val) || 0, currency)} />
                  <Area
                    type="monotone"
                    dataKey={chartTab}
                    stroke={chartTab === 'sales' ? '#6d28d9' : '#2563eb'}
                    fill={chartTab === 'sales' ? '#ede9fe' : '#dbeafe'}
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #eef2ff',
            padding: '1.15rem',
            boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a', marginBottom: '0.5rem' }}>
            Stock Status
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
            <div style={{ position: 'relative', width: '165px', height: '165px', flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {stockStatusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                  {products.length}
                </span>
                <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.15rem' }}>
                  Products
                </span>
              </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.82rem' }}>
              {stockStatusData.map((s) => (
                <div key={s.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: '#334155', fontWeight: 500 }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '999px', backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <span style={{ display: 'inline-flex', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{s.value}</span>
                    <span style={{ color: '#64748b', fontSize: '0.76rem' }}>{s.pct}%</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Selling Products (Left) + Recent Transactions (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.25fr', gap: '1rem' }}>
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #eef2ff',
            padding: '1.15rem',
            boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#0f172a', marginBottom: '0.75rem' }}>
            <Trophy size={17} color="#6d28d9" /> Top Selling Products
          </div>
          {topProducts.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.82rem' }}>
              No sales recorded yet.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem 0.25rem' }}>Product</th>
                  <th style={{ padding: '0.5rem 0.25rem', textAlign: 'right' }}>Sold Qty</th>
                  <th style={{ padding: '0.5rem 0.25rem', textAlign: 'right' }}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.6rem 0.25rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Package size={15} color="#6d28d9" />
                      {p.name}
                    </td>
                    <td style={{ padding: '0.6rem 0.25rem', textAlign: 'right', color: '#475569' }}>{p.qty}</td>
                    <td style={{ padding: '0.6rem 0.25rem', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                      {formatCurrency(p.revenue, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #eef2ff',
            padding: '1.15rem',
            boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
              <Clock size={17} color="#6d28d9" /> Recent Transactions
            </div>
            <Link to={PATHS.APP.SALES} style={{ fontSize: '0.78rem', fontWeight: 600, color: '#6d28d9', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              View All <ArrowRight size={13} />
            </Link>
          </div>
          {recentTransactions.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.82rem' }}>
              No recent transactions yet.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem 0.4rem' }}>Date</th>
                    <th style={{ padding: '0.5rem 0.4rem' }}>Type</th>
                    <th style={{ padding: '0.5rem 0.4rem' }}>Reference</th>
                    <th style={{ padding: '0.5rem 0.4rem' }}>Party</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.6rem 0.4rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {new Date(tx.date).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '0.6rem 0.4rem' }}>
                        <span
                          style={{
                            padding: '0.16rem 0.55rem',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            backgroundColor: tx.type === 'Sale' ? '#dcfce7' : '#ede9fe',
                            color: tx.type === 'Sale' ? '#15803d' : '#6d28d9',
                          }}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td style={{ padding: '0.6rem 0.4rem', fontWeight: 600, color: '#0f172a' }}>{tx.reference}</td>
                      <td style={{ padding: '0.6rem 0.4rem', color: '#475569' }}>{tx.party}</td>
                      <td style={{ padding: '0.6rem 0.4rem', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                        {formatCurrency(tx.amount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
