import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import {
  Plus,
  Trash2,
  Package,
  X,
  Download,
  Upload,
  Box,
  Layers,
  AlertTriangle,
  XCircle,
  LayoutList,
  LayoutGrid,
  SlidersHorizontal,
  Pencil,
} from 'lucide-react';
import {
  bulkImportProductsApi,
  createProductApi,
  deleteProductApi,
  getProductsApi,
  updateProductApi,
} from '../api/products.api';
import type { Product, ProductInput } from '../types/product.types';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';
import { getCategoriesApi } from '../../categories/api/categories.api';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import { PageHeader } from '../../../components/layout/PageHeader';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export function ProductsPage() {
  const queryClient = useQueryClient();
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [unitFilter, setUnitFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'stock_asc'>('newest');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importValidRows, setImportValidRows] = useState<ProductInput[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccessCount, setImportSuccessCount] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [unit, setUnit] = useState('Pcs');
  const [costPrice, setCostPrice] = useState('0');
  const [sellingPrice, setSellingPrice] = useState('0');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['products', search],
    queryFn: () => getProductsApi(search || undefined),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategoriesApi,
  });
  const categories = categoriesData?.categories ?? [];

  const createMutation = useMutation({
    mutationFn: (payload: ProductInput) => createProductApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setModalOpen(false);
      setName('');
      setSku('');
      setBarcode('');
      setCostPrice('0');
      setSellingPrice('0');
      setStock('0');
      setFormError(null);
    },
    onError: (err: Error) => {
      setFormError(err.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ProductInput> }) =>
      updateProductApi(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setModalOpen(false);
      setEditingProduct(null);
      setFormError(null);
    },
    onError: (err: Error) => {
      setFormError(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProductApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const importMutation = useMutation({
    mutationFn: (items: ProductInput[]) => bulkImportProductsApi(items),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setImportSuccessCount(res.count);
      setImportValidRows([]);
    },
  });

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        Name: 'Sample Product',
        SKU: 'SMP-001',
        Barcode: '978123456001',
        Unit: 'Pcs',
        'Purchase Price': 15.0,
        'Sale Price': 25.0,
        Stock: 50,
        'Min Stock': 5,
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    XLSX.writeFile(wb, 'products-template.xlsx');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportSuccessCount(null);
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);

    const valid: ProductInput[] = [];
    const errors: string[] = [];

    rows.forEach((row, idx) => {
      const rowNum = idx + 2;
      const pName = String(row.Name ?? row.name ?? '').trim();
      const pSku = String(row.SKU ?? row.sku ?? '').trim();
      const pCost = Number(row['Purchase Price'] ?? row.costPrice ?? row.Cost ?? 0);
      const pPrice = Number(row['Sale Price'] ?? row.sellingPrice ?? row.Price ?? 0);
      const pStock = Number(row.Stock ?? row.stock ?? 0);
      const pMin = Number(row['Min Stock'] ?? row.minStock ?? 5);

      if (!pName || !pSku) {
        errors.push(`Row ${rowNum}: Missing required Name or SKU`);
        return;
      }
      if (Number.isNaN(pPrice) || pPrice < 0 || Number.isNaN(pCost) || pCost < 0) {
        errors.push(`Row ${rowNum}: Invalid price`);
        return;
      }

      valid.push({
        name: pName,
        sku: pSku,
        barcode: String(row.Barcode ?? row.barcode ?? '').trim() || undefined,
        unit: String(row.Unit ?? row.unit ?? 'Pcs').trim() || 'Pcs',
        costPrice: pCost || 0,
        sellingPrice: pPrice || 0,
        stock: Number.isNaN(pStock) ? 0 : Math.max(0, Math.floor(pStock)),
        minStock: Number.isNaN(pMin) ? 5 : Math.max(0, Math.floor(pMin)),
      });
    });

    setImportValidRows(valid);
    setImportErrors(errors);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setName('');
    setSku('');
    setBarcode('');
    setCategoryName('');
    setUnit('Pcs');
    setCostPrice('0');
    setSellingPrice('0');
    setStock('0');
    setMinStock('5');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setSku(product.sku);
    setBarcode(product.barcode ?? '');
    setCategoryName(product.category?.name ?? '');
    setUnit(product.unit);
    setCostPrice(String(product.costPrice));
    setSellingPrice(String(product.sellingPrice));
    setStock(String(product.stock));
    setMinStock(String(product.minStock));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const payload: ProductInput = {
      name: name.trim(),
      sku: sku.trim(),
      barcode: barcode.trim() || undefined,
      categoryName: categoryName.trim(),
      unit: unit.trim() || 'Pcs',
      costPrice: Number(costPrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      stock: Number(stock) || 0,
      minStock: Number(minStock) || 5,
    };

    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredProducts.map((p) => ({
        Name: p.name,
        SKU: p.sku,
        Barcode: p.barcode ?? '',
        Category: p.category?.name ?? 'General',
        Unit: p.unit,
        'Purchase Price': p.costPrice,
        'Sale Price': p.sellingPrice,
        Stock: p.stock,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    XLSX.writeFile(wb, 'products.xlsx');
  };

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
      if (unitFilter !== 'all' && p.unit.toLowerCase() !== unitFilter.toLowerCase()) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return a.sellingPrice - b.sellingPrice;
      if (sortBy === 'price_desc') return b.sellingPrice - a.sellingPrice;
      if (sortBy === 'stock_asc') return a.stock - b.stock;
      return 0;
    });

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + rowsPerPage);

  const productColumns: Column<Product>[] = [
    {
      key: 'select',
      header: '',
      render: (p) => <input type="checkbox" aria-label={`Select ${p.name}`} />,
    },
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
            <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{p.barcode ?? p.sku}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (p) => (
        <span style={{ padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#f3f4f6', color: '#374151', fontSize: '0.78rem', fontWeight: 500 }}>
          {p.sku}
        </span>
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
      key: 'unit',
      header: 'Unit',
      render: (p) => <span style={{ color: '#374151' }}>{p.unit}</span>,
    },
    {
      key: 'stock',
      header: 'Stock',
      render: (p) => {
        const stockBg = p.stock <= 0 ? '#fee2e2' : p.stock <= p.minStock ? '#ffedd5' : '#dcfce7';
        const stockColor = p.stock <= 0 ? '#b91c1c' : p.stock <= p.minStock ? '#c2410c' : '#15803d';
        return (
          <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600, backgroundColor: stockBg, color: stockColor }}>
            {p.stock}
          </span>
        );
      },
    },
    {
      key: 'costPrice',
      header: 'Purchase Price',
      render: (p) => <span style={{ color: '#374151' }}>{formatCurrency(p.costPrice, currency)}</span>,
    },
    {
      key: 'sellingPrice',
      header: 'Sale Price',
      render: (p) => <span style={{ fontWeight: 600, color: '#111827' }}>{formatCurrency(p.sellingPrice, currency)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => openEditModal(p)}
            aria-label={`Edit ${p.name}`}
            style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#f5f3ff', color: '#6d28d9', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(p.id)}
            aria-label={`Delete ${p.name}`}
            style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#fef2f2', color: '#ef4444', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const pct = (count: number) =>
    totalCount > 0 ? `${((count / totalCount) * 100).toFixed(1)}%` : '0.0%';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Inventory"
        page="Products"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
      />

      {/* Page Header + Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Products
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Add, manage, and track all your products in one place.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            type="button"
            onClick={() => {
              setImportValidRows([]);
              setImportErrors([]);
              setImportSuccessCount(null);
              setImportModalOpen(true);
            }}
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
            <Download size={15} /> Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFile}
            style={{ display: 'none' }}
          />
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
          <button
            type="button"
            onClick={openCreateModal}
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
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
        {[
          {
            label: 'Total Products',
            value: totalCount,
            badge: '+4.3%',
            badgeBg: '#dcfce7',
            badgeColor: '#15803d',
            icon: Box,
            iconBg: '#ede9fe',
            iconColor: '#6d28d9',
          },
          {
            label: 'In Stock',
            value: inStockCount,
            badge: pct(inStockCount),
            badgeBg: '#dcfce7',
            badgeColor: '#15803d',
            icon: Layers,
            iconBg: '#dcfce7',
            iconColor: '#16a34a',
          },
          {
            label: 'Low Stock',
            value: lowStockCount,
            badge: pct(lowStockCount),
            badgeBg: '#ffedd5',
            badgeColor: '#c2410c',
            icon: AlertTriangle,
            iconBg: '#ffedd5',
            iconColor: '#ea580c',
          },
          {
            label: 'Out of Stock',
            value: outOfStockCount,
            badge: pct(outOfStockCount),
            badgeBg: '#fee2e2',
            badgeColor: '#b91c1c',
            icon: XCircle,
            iconBg: '#fee2e2',
            iconColor: '#dc2626',
          },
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
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '999px',
                  backgroundColor: card.iconBg,
                  color: card.iconColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 500 }}>{card.label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.15rem' }}>
                  <span style={{ fontSize: '1.35rem', fontWeight: 700, color: '#111827' }}>{card.value}</span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      padding: '0.15rem 0.45rem',
                      borderRadius: '999px',
                      backgroundColor: card.badgeBg,
                      color: card.badgeColor,
                    }}
                  >
                    {card.badge}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Table Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #eef2ff',
          boxShadow: '0 4px 20px -4px rgba(15, 23, 42, 0.05)',
          overflow: 'hidden',
        }}
      >
        {/* Tabs + View Controls */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.9rem 1.25rem',
            borderBottom: '1px solid #f1f5f9',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {[
              { id: 'all' as const, label: `All Products (${totalCount})` },
              { id: 'in_stock' as const, label: `In Stock (${inStockCount})` },
              { id: 'low_stock' as const, label: `Low Stock (${lowStockCount})` },
              { id: 'out_of_stock' as const, label: `Out of Stock (${outOfStockCount})` },
            ].map((tab) => {
              const active = stockFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStockFilter(tab.id)}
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <div style={{ display: 'flex', backgroundColor: '#f3f4f6', borderRadius: '8px', padding: '0.2rem' }}>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                style={{
                  padding: '0.35rem 0.55rem',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: viewMode === 'list' ? '#6d28d9' : 'transparent',
                  color: viewMode === 'list' ? '#ffffff' : '#6b7280',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <LayoutList size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                style={{
                  padding: '0.35rem 0.55rem',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: viewMode === 'grid' ? '#6d28d9' : 'transparent',
                  color: viewMode === 'grid' ? '#ffffff' : '#6b7280',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <LayoutGrid size={15} />
              </button>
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
        </div>

        {filtersOpen && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              padding: '0.75rem 1.25rem',
              backgroundColor: '#f8fafc',
              borderBottom: '1px solid #e5e7eb',
              fontSize: '0.82rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={{ color: '#4b5563', fontWeight: 600 }}>Unit:</span>
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="input-field"
                style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
              >
                <option value="all">All Units</option>
                <option value="pcs">Pcs</option>
                <option value="kg">Kg</option>
                <option value="box">Box</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={{ color: '#4b5563', fontWeight: 600 }}>Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="input-field"
                style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="stock_asc">Stock: Low to High</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setUnitFilter('all');
                setSortBy('newest');
                setStockFilter('all');
              }}
              style={{
                marginLeft: 'auto',
                background: 'none',
                border: 'none',
                color: '#6d28d9',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.82rem',
              }}
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Table or Grid */}
        {viewMode === 'grid' ? (
          <div style={{ padding: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1rem' }}>
            {filteredProducts.length > 0 && paginatedProducts.map((p) => {
              const stockBg =
                p.stock <= 0 ? '#fee2e2' : p.stock <= p.minStock ? '#ffedd5' : '#dcfce7';
              const stockColor =
                p.stock <= 0 ? '#b91c1c' : p.stock <= p.minStock ? '#c2410c' : '#15803d';
              return (
                <div key={p.id} style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ padding: '0.2rem 0.5rem', borderRadius: '6px', backgroundColor: '#f3f4f6', fontSize: '0.75rem', fontWeight: 500 }}>{p.sku}</span>
                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, backgroundColor: stockBg, color: stockColor }}>{p.stock} {p.unit}</span>
                  </div>
                  <div style={{ fontWeight: 700, color: '#111827' }}>{p.name}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ fontWeight: 700, color: '#6d28d9' }}>{formatCurrency(p.sellingPrice, currency)}</span>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button type="button" onClick={() => openEditModal(p)} style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#f5f3ff', color: '#6d28d9', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" onClick={() => deleteMutation.mutate(p.id)} style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#fef2f2', color: '#ef4444', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <DataTable
            columns={productColumns}
            data={paginatedProducts}
            keyExtractor={(p) => p.id}
            isLoading={isLoading}
            emptyState={
              <div>
                <Package size={28} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
                <div>No products found.</div>
              </div>
            }
            page={safePage}
            rowsPerPage={rowsPerPage}
            totalCount={filteredProducts.length}
            onPageChange={setPage}
            onRowsPerPageChange={(n) => {
              setRowsPerPage(n);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* Import Products Modal */}
      {importModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '560px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Import Products</h2>
              <button type="button" onClick={() => setImportModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
              <span style={{ fontSize: '0.84rem', color: '#4b5563' }}>Need a template with the exact columns?</span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                style={{ background: 'none', border: 'none', color: '#6d28d9', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
              >
                Download Template (.xlsx)
              </button>
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '1.5px dashed #c4b5fd',
                backgroundColor: '#f5f3ff',
                borderRadius: '12px',
                padding: '1.5rem',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <Upload size={24} color="#6d28d9" style={{ marginBottom: '0.4rem' }} />
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#111827' }}>
                Click to upload Excel or CSV file
              </div>
              <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '0.2rem' }}>
                Supports .xlsx, .xls, .csv
              </div>
            </div>

            {importSuccessCount !== null && (
              <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', backgroundColor: '#dcfce7', color: '#15803d', fontSize: '0.86rem', fontWeight: 600 }}>
                Successfully imported {importSuccessCount} products!
              </div>
            )}

            {importErrors.length > 0 && (
              <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.8rem', maxHeight: '100px', overflowY: 'auto' }}>
                {importErrors.map((err, i) => (
                  <div key={i}>{err}</div>
                ))}
              </div>
            )}

            {importValidRows.length > 0 && (
              <div style={{ border: '1px solid #e5e7eb', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ padding: '0.55rem 0.85rem', backgroundColor: '#f8fafc', fontSize: '0.8rem', fontWeight: 600, color: '#111827', borderBottom: '1px solid #e5e7eb' }}>
                  Preview ({importValidRows.length} valid rows)
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ color: '#6b7280', textAlign: 'left', borderBottom: '1px solid #f1f5f9' }}>
                      <th style={{ padding: '0.45rem 0.75rem' }}>Name</th>
                      <th style={{ padding: '0.45rem 0.75rem' }}>SKU</th>
                      <th style={{ padding: '0.45rem 0.75rem' }}>Price</th>
                      <th style={{ padding: '0.45rem 0.75rem' }}>Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importValidRows.slice(0, 5).map((r, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f8fafc' }}>
                        <td style={{ padding: '0.45rem 0.75rem', fontWeight: 500 }}>{r.name}</td>
                        <td style={{ padding: '0.45rem 0.75rem' }}>{r.sku}</td>
                        <td style={{ padding: '0.45rem 0.75rem' }}>{formatCurrency(r.sellingPrice, currency)}</td>
                        <td style={{ padding: '0.45rem 0.75rem' }}>{r.stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" onClick={() => setImportModalOpen(false)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                Close
              </button>
              {importValidRows.length > 0 && (
                <button
                  type="button"
                  disabled={importMutation.isPending}
                  onClick={() => importMutation.mutate(importValidRows)}
                  className="btn-primary"
                  style={{ width: 'auto', padding: '0.6rem 1.25rem' }}
                >
                  {importMutation.isPending ? 'Importing...' : `Import ${importValidRows.length} Products`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Product Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '480px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div style={{ marginBottom: '0.85rem', padding: '0.6rem 0.75rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.82rem' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Product Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wireless Headphones" className="input-field" />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Category</label>
                <select
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>SKU *</label>
                  <input type="text" required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="WH-001" className="input-field" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Barcode</label>
                  <input type="text" value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="978123456001" className="input-field" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Unit</label>
                  <input type="text" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Pcs" className="input-field" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Purchase Price</label>
                  <input type="number" step="0.01" min="0" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Sale Price *</label>
                  <input type="number" step="0.01" min="0" required value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} className="input-field" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Opening Stock</label>
                  <input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Low Stock Alert</label>
                  <input type="number" min="0" value={minStock} onChange={(e) => setMinStock(e.target.value)} className="input-field" />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.25rem' }}>
                  {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
