import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ShoppingCart,
  Plus,
  DollarSign,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import {
  createSaleApi,
  deleteSaleApi,
  getSalesApi,
  type CreateSaleInput,
  type Sale,
} from '../api/sales.api';
import { getProductsApi } from '../../products/api/products.api';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';
import { PATHS } from '../../../app/router/paths';

export function SalesPage() {
  const queryClient = useQueryClient();
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: getSalesApi,
  });
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProductsApi(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateSaleInput) => createSaleApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setModalOpen(false);
      setCustomerName('Walk-in Customer');
      setQuantity('1');
      setNotes('');
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSaleApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    createMutation.mutate({
      customerName: customerName.trim() || 'Walk-in Customer',
      productId,
      quantity: Math.max(1, Math.floor(Number(quantity) || 1)),
      notes: notes.trim() || undefined,
    });
  };

  const sales = data?.sales ?? [];
  const products = productsData?.products ?? [];
  const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const completedCount = sales.filter((s) => s.status === 'completed').length;

  const filtered = sales.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.reference.toLowerCase().includes(q) ||
      s.customerName.toLowerCase().includes(q) ||
      s.items.some((i) => i.product.name.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);

  const columns: Column<Sale>[] = [
    {
      key: 'reference',
      header: 'Reference',
      render: (s) => (
        <span style={{ padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#f3f4f6', color: '#111827', fontSize: '0.78rem', fontWeight: 600 }}>
          {s.reference}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (s) => <span style={{ fontWeight: 600, color: '#111827' }}>{s.customerName}</span>,
    },
    {
      key: 'items',
      header: 'Items',
      render: (s) => (
        <span style={{ color: '#4b5563', fontSize: '0.82rem' }}>
          {s.items.map((i) => `${i.product.name} × ${i.quantity}`).join(', ')}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      render: (s) => (
        <span style={{ fontWeight: 700, color: '#111827' }}>
          {formatCurrency(s.totalAmount, currency)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 600, backgroundColor: '#dcfce7', color: '#15803d', textTransform: 'capitalize' }}>
          {s.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => (
        <button
          type="button"
          onClick={() => deleteMutation.mutate(s.id)}
          aria-label={`Delete ${s.reference}`}
          style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#fef2f2', color: '#ef4444', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <Trash2 size={14} />
        </button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Sales"
        page="Sales"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search sales..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Sales
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Record customer orders and automatically update product stock.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Link
            to={PATHS.POS.CHECKOUT}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.58rem 1rem',
              backgroundColor: '#ffffff',
              border: '1px solid #7c3aed',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '0.86rem',
              color: '#6d28d9',
            }}
          >
            <ShoppingCart size={15} /> Open POS
          </Link>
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
            <Plus size={16} /> New Sale
          </button>
        </div>
      </div>

      {/* 3 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        {[
          { label: 'Total Sales', value: sales.length, icon: ShoppingCart, iconBg: '#ede9fe', iconColor: '#6d28d9' },
          { label: 'Total Revenue', value: formatCurrency(totalRevenue, currency), icon: DollarSign, iconBg: '#dcfce7', iconColor: '#16a34a' },
          { label: 'Completed Orders', value: completedCount, icon: CheckCircle2, iconBg: '#dbeafe', iconColor: '#2563eb' },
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

      <DataTable
        columns={columns}
        data={paginated}
        keyExtractor={(s) => s.id}
        isLoading={isLoading}
        emptyState={
          <div>
            <ShoppingCart size={28} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
            <div>No sales recorded yet. Click &ldquo;New Sale&rdquo; to create one.</div>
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
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>New Sale</h2>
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
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Customer Name</label>
                <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="input-field" />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Product *</label>
                <select required value={productId} onChange={(e) => setProductId(e.target.value)} className="input-field">
                  <option value="">Select product</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatCurrency(p.sellingPrice, currency)} (Stock: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Quantity *</label>
                <input type="number" min="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="input-field" />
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
                  {createMutation.isPending ? 'Saving...' : 'Complete Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
