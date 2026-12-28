import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import {
  createTransferApi,
  deleteTransferApi,
  getTransfersApi,
  updateTransferStatusApi,
  type CreateTransferInput,
  type StockTransfer,
} from '../api/stock-transfers.api';
import { getWarehousesApi } from '../../warehouses/api/warehouses.api';
import { getProductsApi } from '../../products/api/products.api';

export function StockTransfersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [fromWarehouseId, setFromWarehouseId] = useState('');
  const [toWarehouseId, setToWarehouseId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['stock-transfers'],
    queryFn: getTransfersApi,
  });
  const { data: warehousesData } = useQuery({
    queryKey: ['warehouses'],
    queryFn: getWarehousesApi,
  });
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProductsApi(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateTransferInput) => createTransferApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
      setModalOpen(false);
      setNotes('');
      setQuantity('1');
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'pending' | 'completed' | 'cancelled' }) =>
      updateTransferStatusApi(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTransferApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-transfers'] });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (fromWarehouseId === toWarehouseId) {
      setFormError('Source and destination warehouses must be different.');
      return;
    }
    createMutation.mutate({
      fromWarehouseId,
      toWarehouseId,
      productId,
      quantity: Math.max(1, Math.floor(Number(quantity) || 1)),
      notes: notes.trim() || undefined,
    });
  };

  const transfers = data?.transfers ?? [];
  const warehouses = warehousesData?.warehouses ?? [];
  const products = productsData?.products ?? [];

  const pendingCount = transfers.filter((t) => t.status === 'pending').length;
  const completedCount = transfers.filter((t) => t.status === 'completed').length;
  const cancelledCount = transfers.filter((t) => t.status === 'cancelled').length;

  const filtered = transfers.filter((t) => {
    const q = search.trim().toLowerCase();
    if (
      q &&
      !t.reference.toLowerCase().includes(q) &&
      !t.product.name.toLowerCase().includes(q) &&
      !t.fromWarehouse.name.toLowerCase().includes(q) &&
      !t.toWarehouse.name.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);

  const columns: Column<StockTransfer>[] = [
    {
      key: 'reference',
      header: 'Reference',
      render: (t) => (
        <span style={{ padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#f3f4f6', color: '#111827', fontSize: '0.78rem', fontWeight: 600 }}>
          {t.reference}
        </span>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      render: (t) => (
        <div>
          <div style={{ fontWeight: 600, color: '#111827' }}>{t.product.name}</div>
          <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{t.product.sku}</div>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'From → To',
      render: (t) => (
        <div style={{ fontSize: '0.82rem', color: '#374151' }}>
          <strong>{t.fromWarehouse.name}</strong> → <strong>{t.toWarehouse.name}</strong>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Quantity',
      render: (t) => <span style={{ fontWeight: 600, color: '#111827' }}>{t.quantity} {t.product.unit}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => {
        const bg = t.status === 'completed' ? '#dcfce7' : t.status === 'cancelled' ? '#fee2e2' : '#ffedd5';
        const color = t.status === 'completed' ? '#15803d' : t.status === 'cancelled' ? '#b91c1c' : '#c2410c';
        return (
          <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 600, backgroundColor: bg, color, textTransform: 'capitalize' }}>
            {t.status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
          {t.status === 'pending' && (
            <button
              type="button"
              onClick={() => statusMutation.mutate({ id: t.id, status: 'completed' })}
              aria-label={`Complete ${t.reference}`}
              style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#dcfce7', color: '#15803d', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Check size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={() => deleteMutation.mutate(t.id)}
            aria-label={`Delete ${t.reference}`}
            style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#fef2f2', color: '#ef4444', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Inventory"
        page="Stock Transfers"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search transfers..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Stock Transfers
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Move inventory between warehouses and track transfer status.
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
          <Plus size={16} /> New Transfer
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
        {[
          { label: 'Total Transfers', value: transfers.length, icon: ArrowLeftRight, iconBg: '#ede9fe', iconColor: '#6d28d9' },
          { label: 'Pending', value: pendingCount, icon: Clock, iconBg: '#ffedd5', iconColor: '#ea580c' },
          { label: 'Completed', value: completedCount, icon: CheckCircle2, iconBg: '#dcfce7', iconColor: '#16a34a' },
          { label: 'Cancelled', value: cancelledCount, icon: XCircle, iconBg: '#fee2e2', iconColor: '#dc2626' },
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
          { id: 'all' as const, label: `All (${transfers.length})` },
          { id: 'pending' as const, label: `Pending (${pendingCount})` },
          { id: 'completed' as const, label: `Completed (${completedCount})` },
          { id: 'cancelled' as const, label: `Cancelled (${cancelledCount})` },
        ].map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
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
        keyExtractor={(t) => t.id}
        isLoading={isLoading}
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
          <div style={{ width: '100%', maxWidth: '460px', backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>New Stock Transfer</h2>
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
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>From Warehouse *</label>
                  <select required value={fromWarehouseId} onChange={(e) => setFromWarehouseId(e.target.value)} className="input-field">
                    <option value="">Select source</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>To Warehouse *</label>
                  <select required value={toWarehouseId} onChange={(e) => setToWarehouseId(e.target.value)} className="input-field">
                    <option value="">Select destination</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Quantity *</label>
                <input type="number" min="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="input-field" />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Notes</label>
                <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional transfer note" className="input-field" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.25rem' }}>
                  {createMutation.isPending ? 'Creating...' : 'Create Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
