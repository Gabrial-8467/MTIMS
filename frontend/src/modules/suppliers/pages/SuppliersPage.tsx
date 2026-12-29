import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Truck,
  Plus,
  Phone,
  Mail,
  Pencil,
  Trash2,
  X,
  Store,
  User,
  MapPin,
  Tag,
  Hash,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import {
  createSupplierApi,
  deleteSupplierApi,
  getSuppliersApi,
  updateSupplierApi,
  type CreateSupplierInput,
  type Supplier,
} from '../api/suppliers.api';
import { toast } from '../../../stores/toast.store';
import { StatCard } from '../../../components/ui/StatCard';

export function SuppliersPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [name, setName] = useState('');
  const [supplierCode, setSupplierCode] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('');
  const [address, setAddress] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['suppliers'],
    queryFn: getSuppliersApi,
  });

  const resetForm = () => {
    setEditingSupplier(null);
    setName('');
    setSupplierCode(`SUP-${String(suppliers.length + 1).padStart(4, '0')}`);
    setContactPerson('');
    setPhone('');
    setEmail('');
    setCategory('');
    setAddress('');
    setIsActive(true);
    setNotes('');
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateSupplierInput) => createSupplierApi(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setModalOpen(false);
      resetForm();
      toast.success('Supplier added');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to add supplier');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<CreateSupplierInput> }) =>
      updateSupplierApi(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setModalOpen(false);
      resetForm();
      toast.success('Supplier updated');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to update supplier');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSupplierApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.info('Supplier deleted');
    },
  });

  const suppliers = data?.suppliers ?? [];
  const filtered = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.phone ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (s.email ?? '').toLowerCase().includes(search.toLowerCase()),
  );

  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (s: Supplier) => {
    setEditingSupplier(s);
    setName(s.name);
    setPhone(s.phone ?? '');
    setEmail(s.email ?? '');
    setAddress(s.address ?? '');
    setNotes(s.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Supplier name is required.');
      return;
    }
    const payload: CreateSupplierInput = {
      name: name.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    if (editingSupplier) {
      updateMutation.mutate({ id: editingSupplier.id, input: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const columns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier',
      render: (s) => <span style={{ fontWeight: 600, color: '#111827' }}>{s.name}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (s) => <span style={{ color: '#4b5563' }}>{s.phone || '—'}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (s) => <span style={{ color: '#4b5563' }}>{s.email || '—'}</span>,
    },
    {
      key: 'address',
      header: 'Address',
      render: (s) => <span style={{ color: '#6b7280' }}>{s.address || '—'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Added',
      render: (s) => (
        <span style={{ color: '#6b7280', fontSize: '0.82rem' }}>
          {new Date(s.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (s) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <button
            type="button"
            onClick={() => openEditModal(s)}
            aria-label={`Edit ${s.name}`}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6d28d9', padding: '0.25rem' }}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(s.id)}
            aria-label={`Delete ${s.name}`}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '0.25rem' }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  const withPhone = suppliers.filter((s) => Boolean(s.phone)).length;
  const withEmail = suppliers.filter((s) => Boolean(s.email)).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Suppliers"
        page="Suppliers"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search suppliers..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Suppliers
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Manage your supplier directory and contact details.
          </p>
        </div>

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
          <Plus size={16} /> New Supplier
        </button>
      </div>

      {/* 3 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        <StatCard label="Total Suppliers" value={suppliers.length} icon={Truck} iconBg="#f5f3ff" iconColor="#6d28d9" />
        <StatCard label="With Phone" value={withPhone} icon={Phone} iconBg="#eff6ff" iconColor="#2563eb" />
        <StatCard label="With Email" value={withEmail} icon={Mail} iconBg="#f0fdf4" iconColor="#16a34a" />
      </div>

      <DataTable<Supplier>
        columns={columns}
        data={paginated}
        keyExtractor={(s) => s.id}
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

      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '640px',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Store size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                    {editingSupplier ? 'Edit Supplier' : 'Add Supplier'}
                  </h3>
                  <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Create a new supplier to manage purchases.
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}>
                <X size={16} />
              </button>
            </div>
            {formError && (
              <div style={{ marginBottom: '0.85rem', padding: '0.6rem 0.85rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.82rem' }}>
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Supplier Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Store size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '2.3rem' }}
                      placeholder="Enter supplier name"
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Supplier Code
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Hash size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      value={supplierCode}
                      onChange={(e) => setSupplierCode(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '2.3rem', backgroundColor: '#f5f3ff', fontWeight: 600 }}
                      placeholder="SUP-0001"
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Contact Person
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '2.3rem' }}
                      placeholder="Enter contact person name"
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Phone
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '2.3rem' }}
                      placeholder="Enter phone number"
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Email
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '2.3rem' }}
                      placeholder="Enter email address"
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Category
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Tag size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '2.3rem' }}
                    >
                      <option value="">Select category</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Wholesale">Wholesale</option>
                      <option value="Packaging">Packaging</option>
                      <option value="General">General</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Address
                </label>
                <div style={{ position: 'relative' }}>
                  <MapPin size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="input-field"
                    style={{ paddingLeft: '2.3rem' }}
                    placeholder="Enter address"
                  />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 500, color: '#0f172a', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Active supplier
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.55rem 1.05rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.55rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Plus size={15} />
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingSupplier
                      ? 'Save Changes'
                      : 'Add Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
