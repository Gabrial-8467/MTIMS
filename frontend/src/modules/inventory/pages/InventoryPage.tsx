import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import {
  Package,
  AlertTriangle,
  XCircle,
  Layers,
  Box,
  SlidersHorizontal,
  Upload,
  Plus,
  X,
} from 'lucide-react';
import { adjustStockApi, getInventoryApi } from '../api/inventory.api';
import type { Product } from '../../products/types/product.types';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export function InventoryPage() {
  const queryClient = useQueryClient();
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'stock_asc' | 'stock_desc' | 'name_asc'>('stock_asc');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [newStock, setNewStock] = useState('0');

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', search],
    queryFn: () => getInventoryApi(search || undefined),
  });

  const adjustMutation = useMutation({
    mutationFn: ({ id, stock }: { id: string; stock: number }) =>
      adjustStockApi(id, stock),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setAdjustProduct(null);
    },
  });

  const allProducts = data?.products ?? [];
  const inStockCount = allProducts.filter((p) => p.stock > p.minStock).length;
  const lowStockCount = allProducts.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outOfStockCount = allProducts.filter((p) => p.stock <= 0).length;
  const totalCount = allProducts.length;

  const filteredProducts = allProducts
    .filter((p) => {
      if (stockFilter === 'in_stock' && !(p.stock > p.minStock)) return false;
      if (stockFilter === 'low_stock' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
      if (stockFilter === 'out_of_stock' && !(p.stock <= 0)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'stock_desc') return b.stock - a.stock;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return a.stock - b.stock;
    });

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + rowsPerPage);

  const pct = (count: number) =>
    totalCount > 0 ? `${((count / totalCount) * 100).toFixed(1)}%` : '0.0%';

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredProducts.map((p) => ({
        Name: p.name,
        SKU: p.sku,
        Category: p.category?.name ?? 'General',
        Unit: p.unit,
        'Current Stock': p.stock,
        'Min Stock': p.minStock,
        'Stock Value': p.stock * p.costPrice,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    XLSX.writeFile(wb, 'inventory-stock.xlsx');
  };

  const handleAdjustSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!adjustProduct) return;
    adjustMutation.mutate({
      id: adjustProduct.id,
      stock: Math.max(0, Math.floor(Number(newStock) || 0)),
    });
  };

  const columns: Column<Product>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (p) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              backgroundColor: '#f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#4b5563',
              flexShrink: 0,
            }}
          >
            <Package size={16} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: '#111827' }}>{p.name}</div>
            <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{p.sku}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => (
        <span style={{ padding: '0.22rem 0.6rem', borderRadius: '6px', backgroundColor: '#ede9fe', color: '#6d28d9', fontSize: '0.78rem', fontWeight: 600 }}>
          {p.category?.name ?? 'General'}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Current Stock',
      render: (p) => {
        const stockBg = p.stock <= 0 ? '#fee2e2' : p.stock <= p.minStock ? '#ffedd5' : '#dcfce7';
        const stockColor = p.stock <= 0 ? '#b91c1c' : p.stock <= p.minStock ? '#c2410c' : '#15803d';
        return (
          <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600, backgroundColor: stockBg, color: stockColor }}>
            {p.stock} {p.unit}
          </span>
        );
      },
    },
    {
      key: 'minStock',
      header: 'Min Alert',
      render: (p) => <span style={{ color: '#4b5563' }}>{p.minStock} {p.unit}</span>,
    },
    {
      key: 'value',
      header: 'Stock Value',
      render: (p) => (
        <span style={{ fontWeight: 600, color: '#111827' }}>
          {formatCurrency(p.stock * p.costPrice, currency)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <button
          type="button"
          onClick={() => {
            setAdjustProduct(p);
            setNewStock(String(p.stock));
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.35rem 0.7rem',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            backgroundColor: '#f5f3ff',
            color: '#6d28d9',
            fontSize: '0.78rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <Plus size={13} /> Adjust Stock
        </button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Inventory"
        page="Stock Overview"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search inventory..."
      />

      {/* Page Header + Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Stock Overview
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Monitor stock levels, low-stock alerts, and inventory valuation.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.58rem 0.95rem',
            backgroundColor: '#ffffff',
            border: '1px solid #e5e7eb',
            borderRadius: '10px',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#374151',
            cursor: 'pointer',
          }}
        >
          <Upload size={15} /> Export
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
        {[
          { label: 'Total Items', value: totalCount, badge: '100%', badgeBg: '#ede9fe', badgeColor: '#6d28d9', icon: Box, iconBg: '#ede9fe', iconColor: '#6d28d9' },
          { label: 'In Stock', value: inStockCount, badge: pct(inStockCount), badgeBg: '#dcfce7', badgeColor: '#15803d', icon: Layers, iconBg: '#dcfce7', iconColor: '#16a34a' },
          { label: 'Low Stock', value: lowStockCount, badge: pct(lowStockCount), badgeBg: '#ffedd5', badgeColor: '#c2410c', icon: AlertTriangle, iconBg: '#ffedd5', iconColor: '#ea580c' },
          { label: 'Out of Stock', value: outOfStockCount, badge: pct(outOfStockCount), badgeBg: '#fee2e2', badgeColor: '#b91c1c', icon: XCircle, iconBg: '#fee2e2', iconColor: '#dc2626' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '1rem 1.15rem',
                border: '1px solid #eef2ff',
                boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
              }}
            >
              <div style={{ width: '42px', height: '42px', borderRadius: '999px', backgroundColor: card.iconBg, color: card.iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 500 }}>{card.label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.15rem' }}>
                  <span style={{ fontSize: '1.35rem', fontWeight: 700, color: '#111827' }}>{card.value}</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '0.15rem 0.45rem', borderRadius: '999px', backgroundColor: card.badgeBg, color: card.badgeColor }}>
                    {card.badge}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #eef2ff',
          padding: '0.85rem 1.15rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {[
            { id: 'all' as const, label: `All Stock (${totalCount})` },
            { id: 'in_stock' as const, label: `In Stock (${inStockCount})` },
            { id: 'low_stock' as const, label: `Low Stock (${lowStockCount})` },
            { id: 'out_of_stock' as const, label: `Out of Stock (${outOfStockCount})` },
          ].map((tab) => {
            const active = stockFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStockFilter(tab.id);
                  setPage(1);
                }}
                style={{
                  padding: '0.45rem 0.85rem',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: active ? 600 : 500,
                  border: active ? '1px solid #7c3aed' : '1px solid #e5e7eb',
                  backgroundColor: active ? '#f5f3ff' : '#ffffff',
                  color: active ? '#6d28d9' : '#4b5563',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen((o) => !o)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.45rem 0.85rem',
            borderRadius: '8px',
            border: filtersOpen ? '1px solid #7c3aed' : '1px solid #e5e7eb',
            backgroundColor: filtersOpen ? '#f5f3ff' : '#ffffff',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: filtersOpen ? '#6d28d9' : '#374151',
            cursor: 'pointer',
          }}
        >
          <SlidersHorizontal size={14} /> Filters
        </button>
      </div>

      {filtersOpen && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1.15rem', backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e5e7eb', fontSize: '0.82rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ color: '#4b5563', fontWeight: 600 }}>Sort by:</span>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="input-field" style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}>
              <option value="stock_asc">Stock: Low to High</option>
              <option value="stock_desc">Stock: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      )}

      {/* Table */}
      <DataTable
        columns={columns}
        data={paginatedProducts}
        keyExtractor={(p) => p.id}
        isLoading={isLoading}
        page={safePage}
        rowsPerPage={rowsPerPage}
        totalCount={filteredProducts.length}
        onPageChange={setPage}
        onRowsPerPageChange={(n) => {
          setRowsPerPage(n);
          setPage(1);
        }}
      />

      {/* Adjust Stock Modal */}
      {adjustProduct && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '440px', backgroundColor: '#ffffff', borderRadius: '18px', padding: '1.5rem', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '10px', backgroundColor: '#f5f3ff', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Package size={18} />
                </div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#111827' }}>Adjust Stock</h2>
              </div>
              <button type="button" onClick={() => setAdjustProduct(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={18} />
              </button>
            </div>

            {/* Product Summary */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e5e7eb', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#111827' }}>{adjustProduct.name}</div>
                <div style={{ fontSize: '0.76rem', color: '#6b7280', marginTop: '0.15rem' }}>SKU: {adjustProduct.sku}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', color: '#6b7280' }}>Current</div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#111827' }}>{adjustProduct.stock} {adjustProduct.unit}</div>
              </div>
            </div>

            <form onSubmit={handleAdjustSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Quick Adjust
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.4rem' }}>
                  {[-10, -5, -1, 1, 5, 10].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => setNewStock(String(Math.max(0, (Number(newStock) || 0) + delta)))}
                      style={{
                        padding: '0.45rem 0',
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        backgroundColor: delta > 0 ? '#f5f3ff' : '#fef2f2',
                        color: delta > 0 ? '#6d28d9' : '#dc2626',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  New Stock Quantity ({adjustProduct.unit})
                </label>
                <input type="number" min="0" required value={newStock} onChange={(e) => setNewStock(e.target.value)} className="input-field" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.9rem', borderRadius: '10px', backgroundColor: '#f5f3ff', fontSize: '0.82rem' }}>
                <span style={{ color: '#4b5563' }}>Stock Change</span>
                <span style={{ fontWeight: 700, color: (Number(newStock) || 0) - adjustProduct.stock >= 0 ? '#15803d' : '#dc2626' }}>
                  {adjustProduct.stock} → {Math.max(0, Math.floor(Number(newStock) || 0))} {adjustProduct.unit}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setAdjustProduct(null)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                  Cancel
                </button>
                <button type="submit" disabled={adjustMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.25rem' }}>
                  {adjustMutation.isPending ? 'Saving...' : 'Update Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
