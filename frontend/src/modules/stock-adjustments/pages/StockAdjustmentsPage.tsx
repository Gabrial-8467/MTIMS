import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  SlidersHorizontal,
  Plus,
  TrendingUp,
  TrendingDown,
  ClipboardList,
  X,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import {
  createAdjustmentApi,
  getAdjustmentsApi,
  type CreateAdjustmentInput,
  type StockAdjustment,
} from '../api/stock-adjustments.api';
import { getProductsApi } from '../../products/api/products.api';

export function StockAdjustmentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'increase' | 'decrease'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [productId, setProductId] = useState('');
  const [type, setType] = useState<'increase' | 'decrease'>('increase');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('Restock');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['stock-adjustments'],
    queryFn: getAdjustmentsApi,
  });
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProductsApi(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateAdjustmentInput) => createAdjustmentApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setModalOpen(false);
      setQuantity('1');
      setNotes('');
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    createMutation.mutate({
      productId,
      type,
      quantity: Math.max(1, Math.floor(Number(quantity) || 1)),
      reason,
      notes: notes.trim() || undefined,
    });
  };

  const adjustments = data?.adjustments ?? [];
  const products = productsData?.products ?? [];

  const increaseCount = adjustments.filter((a) => a.type === 'increase').length;
  const decreaseCount = adjustments.filter((a) => a.type === 'decrease').length;

  const filtered = adjustments.filter((a) => {
    const q = search.trim().toLowerCase();
    if (
      q &&
      !a.reference.toLowerCase().includes(q) &&
      !a.product.name.toLowerCase().includes(q) &&
      !a.reason.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (typeFilter !== 'all' && a.type !== typeFilter) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);

  const columns: Column<StockAdjustment>[] = [
    {
      key: 'reference',
      header: 'Reference',
      render: (a) => (
        <span style={{ padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#f3f4f6', color: '#111827', fontSize: '0.78rem', fontWeight: 600 }}>
          {a.reference}
        </span>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      render: (a) => (
        <div>
          <div style={{ fontWeight: 600, color: '#111827' }}>{a.product.name}</div>
          <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{a.product.sku}</div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (a) => (
        <span
          style={{
            padding: '0.22rem 0.65rem',
            borderRadius: '999px',
            fontSize: '0.76rem',
            fontWeight: 600,
            backgroundColor: a.type === 'increase' ? '#dcfce7' : '#fee2e2',
            color: a.type === 'increase' ? '#15803d' : '#b91c1c',
            textTransform: 'capitalize',
          }}
        >
          {a.type === 'increase' ? `+${a.quantity}` : `-${a.quantity}`} {a.product.unit}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (a) => <span style={{ color: '#374151', fontWeight: 500 }}>{a.reason}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (a) => (
        <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>
          {new Date(a.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Inventory"
        page="Stock Adjustments"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search adjustments..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Stock Adjustments
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Record manual stock increases, damages, and audit corrections.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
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
          <Plus size={16} /> New Adjustment
        </button>
      </div>

      {/* 3 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        {[
          { label: 'Total Adjustments', value: adjustments.length, icon: ClipboardList, iconBg: '#ede9fe', iconColor: '#6d28d9' },
          { label: 'Stock Increases', value: increaseCount, icon: TrendingUp, iconBg: '#dcfce7', iconColor: '#16a34a' },
          { label: 'Stock Decreases', value: decreaseCount, icon: TrendingDown, iconBg: '#fee2e2', iconColor: '#dc2626' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '1rem 1.15rem', border: '1px solid #eef2ff', boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '999px', backgroundColor: card.iconBg, color: card.iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 500 }}>{card.label}</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem' }}>{card.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Tabs */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #eef2ff', padding: '0.85rem 1.15rem', display: 'flex', gap: '0.5rem' }}>
        {[
          { id: 'all' as const, label: `All (${adjustments.length})` },
          { id: 'increase' as const, label: `Increases (${increaseCount})` },
          { id: 'decrease' as const, label: `Decreases (${decreaseCount})` },
        ].map((tab) => {
          const active = typeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setTypeFilter(tab.id);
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

      <DataTable
        columns={columns}
        data={paginated}
        keyExtractor={(a) => a.id}
        isLoading={isLoading}
        emptyState={
          <div>
            <SlidersHorizontal size={28} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
            <div>No stock adjustments recorded yet.</div>
          </div>
        }
        page={safePage}
        rowsPerPage={rowsPerPage}
        totalCount={filtered.length}
        onPageChange={setPage}
        onRowsPerPageChange={(n) => {
          setRowsPerPage(n);
          setPage(1);
        }}
      />

      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '450px', backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>New Stock Adjustment</h2>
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
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Product *</label>
                <select required value={productId} onChange={(e) => setProductId(e.target.value)} className="input-field">
                  <option value="">Select product</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — Current: {p.stock}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Type *</label>
                  <select value={type} onChange={(e) => setType(e.target.value as 'increase' | 'decrease')} className="input-field">
                    <option value="increase">Increase (+)</option>
                    <option value="decrease">Decrease (-)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Quantity *</label>
                  <input type="number" min="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="input-field" />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Reason *</label>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="input-field">
                  <option value="Restock">Restock</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Audit Correction">Audit Correction</option>
                  <option value="Returned">Returned</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Notes</label>
                <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional note" className="input-field" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.25rem' }}>
                  {createMutation.isPending ? 'Saving...' : 'Save Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
