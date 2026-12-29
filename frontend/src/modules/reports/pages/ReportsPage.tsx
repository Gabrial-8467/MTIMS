import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  DollarSign,
  TrendingUp,
  Package,
  Truck,
  Download,
  Printer,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import { getSalesApi, type Sale } from '../../sales/api/sales.api';
import { getPurchasesApi, type Purchase } from '../../purchases/api/purchases.api';
import { getProductsApi } from '../../products/api/products.api';
import type { Product } from '../../products/types/product.types';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';
import { toast } from '../../../stores/toast.store';
import { StatCard } from '../../../components/ui/StatCard';

type ReportTab = 'sales' | 'purchases' | 'inventory' | 'low_stock';
type DateRange = 'all' | 'today' | '7d' | '30d';

export function ReportsPage() {
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

  const [tab, setTab] = useState<ReportTab>('sales');
  const [chartMetric, setChartMetric] = useState<'all' | 'sales' | 'purchases' | 'inventory'>('all');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data: salesData, isLoading: salesLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: getSalesApi,
  });
  const { data: purchasesData, isLoading: purchasesLoading } = useQuery({
    queryKey: ['purchases'],
    queryFn: getPurchasesApi,
  });
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProductsApi(),
  });

  const allSales = salesData?.sales ?? [];
  const allPurchases = purchasesData?.purchases ?? [];
  const products = productsData?.products ?? [];

  const inRange = (isoDate: string) => {
    if (dateRange === 'all') return true;
    const d = new Date(isoDate).getTime();
    const now = Date.now();
    if (dateRange === 'today') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      return d >= start.getTime();
    }
    const days = dateRange === '7d' ? 7 : 30;
    return d >= now - days * 24 * 60 * 60 * 1000;
  };

  const sales = allSales.filter((s) => inRange(s.createdAt));
  const purchases = allPurchases.filter((p) => inRange(p.createdAt));

  const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalPurchases = purchases.reduce((sum, p) => sum + p.totalAmount, 0);
  const netProfit = totalRevenue - totalPurchases;
  const inventoryValue = products.reduce((sum, p) => sum + p.costPrice * p.stock, 0);
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  const avgOrderValue = sales.length > 0 ? totalRevenue / sales.length : 0;
  const profitMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  const customerTotals = new Map<string, number>();
  for (const s of sales) {
    customerTotals.set(s.customerName, (customerTotals.get(s.customerName) ?? 0) + s.totalAmount);
  }
  const topCustomer = [...customerTotals.entries()].sort((a, b) => b[1] - a[1])[0];

  const supplierTotals = new Map<string, number>();
  for (const p of purchases) {
    supplierTotals.set(p.supplierName, (supplierTotals.get(p.supplierName) ?? 0) + p.totalAmount);
  }
  const topSupplier = [...supplierTotals.entries()].sort((a, b) => b[1] - a[1])[0];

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
  const trendData = [...trendMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  const pnlChartData = [
    { name: 'Revenue', amount: totalRevenue },
    { name: 'Purchases', amount: totalPurchases },
    { name: netProfit >= 0 ? 'Net Profit' : 'Net Loss', amount: Math.abs(netProfit) },
  ];

  const chartData =
    chartMetric === 'sales'
      ? sales.slice(0, 8).map((s) => ({ name: s.reference, amount: s.totalAmount }))
      : chartMetric === 'purchases'
        ? purchases.slice(0, 8).map((p) => ({ name: p.reference, amount: p.totalAmount }))
        : chartMetric === 'inventory'
          ? [...products]
              .sort((a, b) => b.costPrice * b.stock - a.costPrice * a.stock)
              .slice(0, 8)
              .map((p) => ({
                name: p.name.length > 12 ? `${p.name.slice(0, 12)}…` : p.name,
                amount: Number((p.costPrice * p.stock).toFixed(2)),
              }))
          : [
              { name: 'Sales', amount: totalRevenue },
              { name: 'Purchases', amount: totalPurchases },
              { name: 'Inventory', amount: inventoryValue },
              { name: 'Net', amount: Math.max(0, netProfit) },
            ];

  const productSalesMap = new Map<string, { name: string; revenue: number }>();
  for (const s of sales) {
    for (const item of s.items ?? []) {
      const prev = productSalesMap.get(item.productId) ?? {
        name: item.product?.name ?? 'Product',
        revenue: 0,
      };
      prev.revenue += item.totalPrice;
      productSalesMap.set(item.productId, prev);
    }
  }

  const topProductsChart = [...productSalesMap.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((p) => ({
      name: p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name,
      value: Number(p.revenue.toFixed(2)),
    }));

  const handleExport = () => {
    const wb = XLSX.utils.book_new();
    if (tab === 'sales') {
      const rows = sales.map((s) => ({
        Reference: s.reference,
        Customer: s.customerName,
        Total: s.totalAmount,
        Status: s.status,
        Date: new Date(s.createdAt).toLocaleDateString(),
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Sales');
    } else if (tab === 'purchases') {
      const rows = purchases.map((p) => ({
        Reference: p.reference,
        Supplier: p.supplierName,
        Total: p.totalAmount,
        Status: p.status,
        Date: new Date(p.createdAt).toLocaleDateString(),
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Purchases');
    } else {
      const rows = products.map((p) => ({
        SKU: p.sku,
        Product: p.name,
        Stock: p.stock,
        CostPrice: p.costPrice,
        SellingPrice: p.sellingPrice,
        StockValue: p.costPrice * p.stock,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Inventory');
    }
    XLSX.writeFile(wb, `mtims-${tab}-report.xlsx`);
    toast.success(`Exported ${tab} report`);
  };

  const filteredSales = sales.filter(
    (s) =>
      s.reference.toLowerCase().includes(search.toLowerCase()) ||
      s.customerName.toLowerCase().includes(search.toLowerCase()),
  );
  const filteredPurchases = purchases.filter(
    (p) =>
      p.reference.toLowerCase().includes(search.toLowerCase()) ||
      p.supplierName.toLowerCase().includes(search.toLowerCase()),
  );
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()),
  );

  const salesColumns: Column<Sale>[] = [
    { key: 'reference', header: 'Reference', render: (s) => <span style={{ fontWeight: 600, color: '#6d28d9' }}>{s.reference}</span> },
    { key: 'customerName', header: 'Customer', render: (s) => <span>{s.customerName}</span> },
    { key: 'totalAmount', header: 'Total', render: (s) => <span style={{ fontWeight: 600 }}>{formatCurrency(s.totalAmount, currency)}</span> },
    { key: 'status', header: 'Status', render: (s) => <span style={{ textTransform: 'capitalize' }}>{s.status}</span> },
    { key: 'createdAt', header: 'Date', render: (s) => <span style={{ color: '#6b7280' }}>{new Date(s.createdAt).toLocaleDateString()}</span> },
  ];

  const purchaseColumns: Column<Purchase>[] = [
    { key: 'reference', header: 'Reference', render: (p) => <span style={{ fontWeight: 600, color: '#6d28d9' }}>{p.reference}</span> },
    { key: 'supplierName', header: 'Supplier', render: (p) => <span>{p.supplierName}</span> },
    { key: 'totalAmount', header: 'Total', render: (p) => <span style={{ fontWeight: 600 }}>{formatCurrency(p.totalAmount, currency)}</span> },
    { key: 'status', header: 'Status', render: (p) => <span style={{ textTransform: 'capitalize' }}>{p.status}</span> },
    { key: 'createdAt', header: 'Date', render: (p) => <span style={{ color: '#6b7280' }}>{new Date(p.createdAt).toLocaleDateString()}</span> },
  ];

  const inventoryColumns: Column<Product>[] = [
    { key: 'sku', header: 'SKU', render: (p) => <span style={{ fontWeight: 600, color: '#64748b' }}>{p.sku}</span> },
    { key: 'name', header: 'Product', render: (p) => <span style={{ fontWeight: 600, color: '#111827' }}>{p.name}</span> },
    { key: 'stock', header: 'Stock', render: (p) => <span>{p.stock}</span> },
    { key: 'costPrice', header: 'Cost Price', render: (p) => <span>{formatCurrency(p.costPrice, currency)}</span> },
    { key: 'value', header: 'Stock Value', render: (p) => <span style={{ fontWeight: 700, color: '#6d28d9' }}>{formatCurrency(p.costPrice * p.stock, currency)}</span> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Reports"
        page="Reports"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search reports..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Reports &amp; Analytics
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Financial overview across sales, purchases, and inventory valuation.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '10px', gap: '0.2rem' }}>
            {([
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
            ] as const).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setDateRange(r.id);
                  setPage(1);
                }}
                style={{
                  padding: '0.35rem 0.7rem',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: dateRange === r.id ? '#ffffff' : 'transparent',
                  color: dateRange === r.id ? '#6d28d9' : '#64748b',
                  boxShadow: dateRange === r.id ? '0 1px 2px rgba(15, 23, 42, 0.08)' : 'none',
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.58rem 0.95rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <Printer size={15} /> Print
          </button>
          <button
            type="button"
            onClick={handleExport}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.6rem 1.15rem',
              background: 'linear-gradient(90deg, #7c3aed, #6d28d9)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '0.86rem',
              cursor: 'pointer',
              boxShadow: '0 6px 16px -4px rgba(109, 40, 217, 0.35)',
            }}
          >
            <Download size={16} /> Export Excel
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
        <StatCard label="Total Revenue" sub={`${sales.length} orders`} value={formatCurrency(totalRevenue, currency)} icon={DollarSign} iconBg="#f5f3ff" iconColor="#6d28d9" />
        <StatCard label="Total Purchases" sub={`${purchases.length} POs`} value={formatCurrency(totalPurchases, currency)} icon={Truck} iconBg="#eff6ff" iconColor="#2563eb" />
        <StatCard label="Net Margin" sub={netProfit >= 0 ? 'Profitable' : 'Deficit'} value={formatCurrency(netProfit, currency)} icon={TrendingUp} iconBg="#f0fdf4" iconColor={netProfit >= 0 ? '#16a34a' : '#dc2626'} />
        <StatCard label="Inventory Value" sub={`${totalUnits} units`} value={formatCurrency(inventoryValue, currency)} icon={Package} iconBg="#fff7ed" iconColor="#ea580c" />
      </div>

      {/* 2-Column Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #eef2ff', padding: '1.15rem', boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
              Financial Summary
            </span>
            <select
              value={chartMetric}
              onChange={(e) => setChartMetric(e.target.value as 'all' | 'sales' | 'purchases' | 'inventory')}
              aria-label="Select financial chart metric"
              style={{
                padding: '0.4rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid #ddd6fe',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#6d28d9',
                backgroundColor: '#f5f3ff',
                boxShadow: '0 1px 3px rgba(109, 40, 217, 0.08)',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="all">All Overview</option>
              <option value="sales">Sales Orders</option>
              <option value="purchases">Purchase Orders</option>
              <option value="inventory">Inventory Value</option>
            </select>
          </div>
          <div style={{ width: '100%', height: '220px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(val) => formatCurrency(Number(val) || 0, currency)} />
                <Bar dataKey="amount" fill="#7c3aed" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #eef2ff', padding: '1.15rem', boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)' }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a', marginBottom: '0.75rem' }}>
            Top 5 Best-Selling Products
          </div>
          <div style={{ width: '100%', height: '220px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProductsChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(val) => formatCurrency(Number(val) || 0, currency)} />
                <Bar dataKey="value" fill="#2563eb" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Profit & Loss (Left) + Sales vs Purchases Trend (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '1rem', alignItems: 'stretch' }}>
        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #eef2ff', padding: '1.15rem', boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
              Profit &amp; Loss
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.2rem 0.6rem',
                borderRadius: '999px',
                backgroundColor: netProfit >= 0 ? '#f0fdf4' : '#fef2f2',
                color: netProfit >= 0 ? '#16a34a' : '#dc2626',
              }}
            >
              {netProfit >= 0 ? `+${formatCurrency(netProfit, currency)}` : `-${formatCurrency(Math.abs(netProfit), currency)}`}
            </span>
          </div>
          <div style={{ width: '100%', height: '210px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pnlChartData}
                  dataKey="amount"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  <Cell fill="#6d28d9" />
                  <Cell fill="#2563eb" />
                  <Cell fill={netProfit >= 0 ? '#16a34a' : '#dc2626'} />
                </Pie>
                <Tooltip formatter={(val) => formatCurrency(Number(val) || 0, currency)} />
                <Legend verticalAlign="bottom" height={28} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #eef2ff', padding: '1.15rem', boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)' }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a', marginBottom: '0.75rem' }}>
            Sales vs. Purchases Trend
          </div>
          <div style={{ width: '100%', height: '210px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(val) => formatCurrency(Number(val) || 0, currency)} />
                <Legend verticalAlign="top" height={28} iconType="circle" />
                <Area type="monotone" dataKey="sales" name="Sales" stroke="#6d28d9" fill="#ede9fe" strokeWidth={2} />
                <Area type="monotone" dataKey="purchases" name="Purchases" stroke="#2563eb" fill="#dbeafe" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3-Column Business Insights */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #eef2ff', padding: '0.9rem 1.1rem', boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Top Customer</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.25rem' }}>
            <span style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0f172a' }}>
              {topCustomer ? topCustomer[0] : '—'}
            </span>
            <span style={{ fontSize: '0.82rem', color: '#6d28d9', fontWeight: 700 }}>
              {topCustomer ? formatCurrency(topCustomer[1], currency) : 'No sales yet'}
            </span>
          </div>
        </div>
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #eef2ff', padding: '0.9rem 1.1rem', boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Top Supplier</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.25rem' }}>
            <span style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0f172a' }}>
              {topSupplier ? topSupplier[0] : '—'}
            </span>
            <span style={{ fontSize: '0.82rem', color: '#2563eb', fontWeight: 700 }}>
              {topSupplier ? formatCurrency(topSupplier[1], currency) : 'No purchases yet'}
            </span>
          </div>
        </div>
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #eef2ff', padding: '0.9rem 1.1rem', boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Avg Order Value &amp; Margin</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.25rem' }}>
            <span style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0f172a' }}>
              {formatCurrency(avgOrderValue, currency)}
            </span>
            <span style={{ fontSize: '0.82rem', color: profitMarginPct >= 0 ? '#16a34a' : '#dc2626', fontWeight: 700 }}>
              {profitMarginPct.toFixed(1)}% margin
            </span>
          </div>
        </div>
      </div>

      {/* Report Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {([
          { id: 'sales', label: 'Sales Report' },
          { id: 'purchases', label: 'Purchases Report' },
          { id: 'inventory', label: 'Inventory Valuation' },
          { id: 'low_stock', label: `Low Stock (${lowStockProducts.length})` },
        ] as const).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setPage(1);
              }}
              style={{
                padding: '0.4rem 0.95rem',
                borderRadius: '999px',
                border: active ? '1px solid #6d28d9' : '1px solid #e2e8f0',
                backgroundColor: active ? '#f5f3ff' : '#ffffff',
                color: active ? '#6d28d9' : '#64748b',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'sales' && (
        <DataTable<Sale>
          columns={salesColumns}
          data={filteredSales.slice((page - 1) * rowsPerPage, page * rowsPerPage)}
          keyExtractor={(s) => s.id}
          isLoading={salesLoading}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={filteredSales.length}
          onPageChange={setPage}
          onRowsPerPageChange={(n) => {
            setRowsPerPage(n);
            setPage(1);
          }}
        />
      )}

      {tab === 'purchases' && (
        <DataTable<Purchase>
          columns={purchaseColumns}
          data={filteredPurchases.slice((page - 1) * rowsPerPage, page * rowsPerPage)}
          keyExtractor={(p) => p.id}
          isLoading={purchasesLoading}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={filteredPurchases.length}
          onPageChange={setPage}
          onRowsPerPageChange={(n) => {
            setRowsPerPage(n);
            setPage(1);
          }}
        />
      )}

      {tab === 'inventory' && (
        <DataTable<Product>
          columns={inventoryColumns}
          data={filteredProducts.slice((page - 1) * rowsPerPage, page * rowsPerPage)}
          keyExtractor={(p) => p.id}
          isLoading={productsLoading}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={filteredProducts.length}
          onPageChange={setPage}
          onRowsPerPageChange={(n) => {
            setRowsPerPage(n);
            setPage(1);
          }}
        />
      )}
      {tab === 'low_stock' && (
        <DataTable<Product>
          columns={inventoryColumns}
          data={lowStockProducts
            .filter(
              (p) =>
                p.name.toLowerCase().includes(search.toLowerCase()) ||
                p.sku.toLowerCase().includes(search.toLowerCase()),
            )
            .slice((page - 1) * rowsPerPage, page * rowsPerPage)}
          keyExtractor={(p) => p.id}
          isLoading={productsLoading}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={lowStockProducts.length}
          onPageChange={setPage}
          onRowsPerPageChange={(n) => {
            setRowsPerPage(n);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}
