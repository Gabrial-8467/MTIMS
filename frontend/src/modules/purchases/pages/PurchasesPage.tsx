import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Truck,
  Plus,
  DollarSign,
  CheckCircle2,
  Trash2,
  Pencil,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import {
  createPurchaseApi,
  deletePurchaseApi,
  getPurchasesApi,
  updatePurchaseApi,
  type CreatePurchaseInput,
  type Purchase,
} from '../api/purchases.api';
import { getProductsApi } from '../../products/api/products.api';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';
import { toast } from '../../../stores/toast.store';
import { StatCard } from '../../../components/ui/StatCard';
import { CreatePurchaseModal } from '../components/CreatePurchaseModal';

export function PurchasesPage() {
  const queryClient = useQueryClient();
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'received' | 'pending' | 'cancelled'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['purchases'],
    queryFn: getPurchasesApi,
  });
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProductsApi(),
  });

  const createMutation = useMutation({
    mutationFn: (input: CreatePurchaseInput) => createPurchaseApi(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setModalOpen(false);
      setFormError(null);
      toast.success('Purchase recorded and stock updated');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to record purchase');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<CreatePurchaseInput> }) =>
      updatePurchaseApi(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      setModalOpen(false);
      setEditingPurchase(null);
      setFormError(null);
      toast.success('Purchase updated');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to update purchase');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePurchaseApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      toast.info('Purchase deleted');
    },
  });

  const purchases = data?.purchases ?? [];
  const products = productsData?.products ?? [];
  const filtered = purchases.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesSearch =
      p.reference.toLowerCase().includes(search.toLowerCase()) ||
      p.supplierName.toLowerCase().includes(search.toLowerCase()) ||
      p.items.some((i) => i.product.name.toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const totalSpent = purchases.reduce((sum, p) => sum + p.totalAmount, 0);
  const totalOrders = purchases.length;
  const receivedOrders = purchases.filter((p) => p.status === 'received').length;

  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const columns: Column<Purchase>[] = [
    {
      key: 'reference',
      header: 'Reference',
      render: (p) => <span style={{ fontWeight: 600, color: '#6d28d9' }}>{p.reference}</span>,
    },
    {
      key: 'supplierName',
      header: 'Supplier',
      render: (p) => <span style={{ fontWeight: 500, color: '#111827' }}>{p.supplierName}</span>,
    },
    {
      key: 'items',
      header: 'Items',
      render: (p) => (
        <span style={{ color: '#4b5563' }}>
          {p.items.map((i) => `${i.product.name} × ${i.quantity}`).join(', ')}
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Total Cost',
      render: (p) => (
        <span style={{ fontWeight: 600, color: '#111827' }}>
          {formatCurrency(p.totalAmount, currency)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            fontSize: '0.75rem',
            fontWeight: 600,
            backgroundColor: p.status === 'received' ? '#dcfce7' : '#f1f5f9',
            color: p.status === 'received' ? '#15803d' : '#475569',
            textTransform: 'capitalize',
          }}
        >
          {p.status}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (p) => (
        <span style={{ color: '#6b7280', fontSize: '0.82rem' }}>
          {new Date(p.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (p) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setEditingPurchase(p);
              setModalOpen(true);
            }}
            aria-label={`Edit ${p.reference}`}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#6d28d9',
              padding: '0.25rem',
            }}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(p.id)}
            aria-label={`Delete ${p.reference}`}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#9ca3af',
              padding: '0.25rem',
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Purchases"
        page="Purchases"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search purchases..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Purchases
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Record supplier purchase orders and automatically restock inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setEditingPurchase(null);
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
          <Plus size={16} /> New Purchase
        </button>
      </div>

      {/* 3 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        <StatCard label="Total Spent" value={formatCurrency(totalSpent, currency)} icon={DollarSign} iconBg="#f5f3ff" iconColor="#6d28d9" />
        <StatCard label="Purchase Orders" value={totalOrders} icon={Truck} iconBg="#eff6ff" iconColor="#2563eb" />
        <StatCard label="Received" value={receivedOrders} icon={CheckCircle2} iconBg="#f0fdf4" iconColor="#16a34a" />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
        {(['all', 'received', 'pending', 'cancelled'] as const).map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              style={{
                padding: '0.35rem 0.85rem',
                borderRadius: '999px',
                border: active ? '1px solid #6d28d9' : '1px solid #e2e8f0',
                backgroundColor: active ? '#f5f3ff' : '#ffffff',
                color: active ? '#6d28d9' : '#64748b',
                fontSize: '0.78rem',
                fontWeight: 600,
                textTransform: 'capitalize',
                cursor: 'pointer',
              }}
            >
              {st}
            </button>
          );
        })}
      </div>

      <DataTable<Purchase>
        columns={columns}
        data={paginated}
        keyExtractor={(p) => p.id}
        isLoading={isLoading}
        page={page}
        rowsPerPage={rowsPerPage}
        totalCount={filtered.length}
        onPageChange={setPage}
        onRowsPerPageChange={(n) => {
          setRowsPerPage(n);
          setPage(1);
        }}
      />

      <CreatePurchaseModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPurchase(null);
        }}
        products={products}
        currency={currency}
        nextSequence={purchases.length + 1}
        editingPurchase={editingPurchase}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        error={formError}
        onSubmit={(input) => {
          if (editingPurchase) {
            updateMutation.mutate({ id: editingPurchase.id, input });
          } else {
            createMutation.mutate(input);
          }
        }}
      />
    </div>
  );
}
