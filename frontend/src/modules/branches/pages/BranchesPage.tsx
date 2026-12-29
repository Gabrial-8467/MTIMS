import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  GitBranch,
  Plus,
  CheckCircle2,
  Hash,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import {
  createBranchApi,
  deleteBranchApi,
  getBranchesApi,
  updateBranchApi,
  type Branch,
  type CreateBranchInput,
} from '../api/branches.api';
import { toast } from '../../../stores/toast.store';
import { useBranchStore } from '../../../stores/branch.store';
import { useTenantStore } from '../../../stores/tenant.store';
import { StatCard } from '../../../components/ui/StatCard';

export function BranchesPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const activeTenant = useTenantStore((s) => s.activeTenant);
  const activeBranch = useBranchStore((s) => s.activeBranch);
  const setActiveBranch = useBranchStore((s) => s.setActiveBranch);
  const setStoreBranches = useBranchStore((s) => s.setBranches);

  const { data, isLoading } = useQuery({
    queryKey: ['branches'],
    queryFn: getBranchesApi,
  });

  useEffect(() => {
    if (data?.branches) {
      setStoreBranches(
        data.branches.map((b) => ({
          id: b.id,
          tenantId: activeTenant?.id ?? '',
          name: b.name,
          code: b.code,
          isDefault: b.isDefault,
        })),
      );
    }
  }, [data?.branches, activeTenant?.id, setStoreBranches]);

  const resetForm = () => {
    setEditingBranch(null);
    setName('');
    setCode('');
    setIsDefault(false);
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateBranchInput) => createBranchApi(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      setModalOpen(false);
      resetForm();
      toast.success('Branch added');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to add branch');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<CreateBranchInput> }) =>
      updateBranchApi(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      setModalOpen(false);
      resetForm();
      toast.success('Branch updated');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to update branch');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteBranchApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.info('Branch deleted');
    },
  });

  const branches = data?.branches ?? [];
  const filtered = branches.filter(
    (b) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.code.toLowerCase().includes(search.toLowerCase()),
  );

  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (b: Branch) => {
    setEditingBranch(b);
    setName(b.name);
    setCode(b.code);
    setIsDefault(b.isDefault);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !code.trim()) {
      setFormError('Branch name and code are required.');
      return;
    }
    const payload: CreateBranchInput = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      isDefault,
    };

    if (editingBranch) {
      updateMutation.mutate({ id: editingBranch.id, input: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const columns: Column<Branch>[] = [
    {
      key: 'name',
      header: 'Branch Name',
      render: (b) => <span style={{ fontWeight: 600, color: '#111827' }}>{b.name}</span>,
    },
    {
      key: 'code',
      header: 'Code',
      render: (b) => (
        <span style={{ fontWeight: 600, color: '#6d28d9', backgroundColor: '#f5f3ff', padding: '0.15rem 0.5rem', borderRadius: '6px', fontSize: '0.78rem' }}>
          {b.code}
        </span>
      ),
    },
    {
      key: 'isDefault',
      header: 'Default',
      render: (b) =>
        b.isDefault ? (
          <span style={{ padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#dcfce7', color: '#15803d' }}>
            Default
          </span>
        ) : (
          <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>—</span>
        ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (b) => (
        <span style={{ color: '#6b7280', fontSize: '0.82rem' }}>
          {new Date(b.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (b) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          {activeTenant?.role === 'owner' && (
            <button
              type="button"
              onClick={() => {
                setActiveBranch({
                  id: b.id,
                  tenantId: activeTenant?.id ?? '',
                  name: b.name,
                  code: b.code,
                  isDefault: b.isDefault,
                });
                queryClient.invalidateQueries();
                toast.success(`Switched to ${b.name}`);
              }}
              style={{
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                border: activeBranch?.id === b.id ? '1px solid #6d28d9' : '1px solid #e2e8f0',
                backgroundColor: activeBranch?.id === b.id ? '#f5f3ff' : '#ffffff',
                color: activeBranch?.id === b.id ? '#6d28d9' : '#475569',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {activeBranch?.id === b.id ? 'Active' : 'Switch'}
            </button>
          )}
          <button
            type="button"
            onClick={() => openEditModal(b)}
            aria-label={`Edit ${b.name}`}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6d28d9', padding: '0.25rem' }}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(b.id)}
            aria-label={`Delete ${b.name}`}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '0.25rem' }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  const defaultBranch = branches.find((b) => b.isDefault);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Branches"
        page="Branches"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search branches..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Branches
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Manage store locations and branch codes.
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
          <Plus size={16} /> New Branch
        </button>
      </div>

      {/* 3 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        <StatCard label="Total Branches" value={branches.length} icon={GitBranch} iconBg="#f5f3ff" iconColor="#6d28d9" />
        <StatCard label="Default Branch" value={defaultBranch?.name ?? 'None'} icon={CheckCircle2} iconBg="#f0fdf4" iconColor="#16a34a" />
        <StatCard label="Active Codes" value={branches.length} icon={Hash} iconBg="#eff6ff" iconColor="#2563eb" />
      </div>

      <DataTable<Branch>
        columns={columns}
        data={paginated}
        keyExtractor={(b) => b.id}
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
              maxWidth: '420px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '1.4rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', paddingBottom: '0.85rem', borderBottom: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <GitBranch size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                    {editingBranch ? 'Edit Branch' : 'New Branch'}
                  </h3>
                  <p style={{ margin: '0.1rem 0 0', fontSize: '0.76rem', color: '#64748b' }}>
                    Configure store location and branch code
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}>
                <X size={16} />
              </button>
            </div>
            {formError && (
              <div style={{ marginBottom: '0.85rem', padding: '0.6rem 0.85rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.82rem' }}>
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Branch Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="e.g. Main Branch"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Branch Code <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="input-field"
                  placeholder="e.g. MAIN"
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 500, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                />
                Set as default branch
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.3rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.55rem 0.95rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.55rem 1.2rem' }}>
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingBranch
                      ? 'Save Changes'
                      : 'Add Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
