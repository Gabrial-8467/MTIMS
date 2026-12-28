import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Warehouse, Plus, Pencil, Trash2, X, CheckCircle2, XCircle, MapPin } from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import {
  createWarehouseApi,
  deleteWarehouseApi,
  getWarehousesApi,
  updateWarehouseApi,
  type WarehouseInput,
  type WarehouseItem,
} from '../api/warehouses.api';

export function WarehousesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WarehouseItem | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState('1000');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['warehouses'],
    queryFn: getWarehousesApi,
  });

  const createMutation = useMutation({
    mutationFn: (payload: WarehouseInput) => createWarehouseApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      setModalOpen(false);
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<WarehouseInput> }) =>
      updateWarehouseApi(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      setModalOpen(false);
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteWarehouseApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCode('');
    setLocation('');
    setCapacity('1000');
    setIsActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (w: WarehouseItem) => {
    setEditing(w);
    setName(w.name);
    setCode(w.code);
    setLocation(w.location);
    setCapacity(String(w.capacity));
    setIsActive(w.isActive);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    setFormError(null);
    const payload: WarehouseInput = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      location: location.trim(),
      capacity: Number(capacity) || 0,
      isActive,
    };
    if (editing) {
      updateMutation.mutate({ id: editing.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const warehouses = data?.warehouses ?? [];
  const activeCount = warehouses.filter((w) => w.isActive).length;
  const inactiveCount = warehouses.length - activeCount;

  const filtered = warehouses.filter((w) => {
    const q = search.trim().toLowerCase();
    if (q && !w.name.toLowerCase().includes(q) && !w.code.toLowerCase().includes(q) && !w.location.toLowerCase().includes(q)) {
      return false;
    }
    if (statusFilter === 'active' && !w.isActive) return false;
    if (statusFilter === 'inactive' && w.isActive) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);

  const columns: Column<WarehouseItem>[] = [
    {
      key: 'name',
      header: 'Warehouse',
      render: (w) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6d28d9', flexShrink: 0 }}>
            <Warehouse size={16} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: '#111827' }}>{w.name}</div>
            <div style={{ fontSize: '0.72rem', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <MapPin size={11} /> {w.location || 'Unassigned'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'code',
      header: 'Code',
      render: (w) => (
        <span style={{ padding: '0.22rem 0.55rem', borderRadius: '6px', backgroundColor: '#f3f4f6', color: '#374151', fontSize: '0.78rem', fontWeight: 500 }}>
          {w.code}
        </span>
      ),
    },
    {
      key: 'capacity',
      header: 'Capacity',
      render: (w) => <span style={{ color: '#374151', fontWeight: 500 }}>{w.capacity.toLocaleString()} units</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (w) => (
        <span
          style={{
            padding: '0.22rem 0.65rem',
            borderRadius: '999px',
            fontSize: '0.76rem',
            fontWeight: 600,
            backgroundColor: w.isActive ? '#dcfce7' : '#fee2e2',
            color: w.isActive ? '#15803d' : '#b91c1c',
          }}
        >
          {w.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (w) => (
        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => openEdit(w)}
            aria-label={`Edit ${w.name}`}
            style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#f5f3ff', color: '#6d28d9', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(w.id)}
            aria-label={`Delete ${w.name}`}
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
        page="Warehouses"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search warehouses..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Warehouses
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Manage storage locations, capacities, and warehouse status.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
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
          <Plus size={16} /> Add Warehouse
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        {[
          { label: 'Total Warehouses', value: warehouses.length, icon: Warehouse, iconBg: '#ede9fe', iconColor: '#6d28d9' },
          { label: 'Active', value: activeCount, icon: CheckCircle2, iconBg: '#dcfce7', iconColor: '#16a34a' },
          { label: 'Inactive', value: inactiveCount, icon: XCircle, iconBg: '#fee2e2', iconColor: '#dc2626' },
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

      <div style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #eef2ff', padding: '0.85rem 1.15rem', display: 'flex', gap: '0.5rem' }}>
        {[
          { id: 'all' as const, label: `All Warehouses (${warehouses.length})` },
          { id: 'active' as const, label: `Active (${activeCount})` },
          { id: 'inactive' as const, label: `Inactive (${inactiveCount})` },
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
        keyExtractor={(w) => w.id}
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
          <div style={{ width: '100%', maxWidth: '440px', backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>{editing ? 'Edit Warehouse' : 'Add Warehouse'}</h2>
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
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Warehouse Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Main Central Warehouse" className="input-field" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Code *</label>
                  <input type="text" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="WH-MAIN" className="input-field" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Capacity</label>
                  <input type="number" min="0" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="input-field" />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>Location</label>
                <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. New York, NY" className="input-field" />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} style={{ accentColor: '#6d28d9' }} />
                Active warehouse
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.25rem' }}>
                  {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save Warehouse'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
