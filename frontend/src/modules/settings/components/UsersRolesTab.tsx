import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, Plus, Pencil, Trash2, X } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import {
  createRoleApi,
  deleteRoleApi,
  getRolesApi,
  updateRoleApi,
  type Role,
} from '../../roles/api/roles.api';
import { toast } from '../../../stores/toast.store';

const AVAILABLE_PERMISSIONS = [
  'Dashboard',
  'Products',
  'Categories',
  'Inventory',
  'Stock Adjustments',
  'Stock Transfers',
  'POS Checkout',
  'Sales',
  'Purchases',
  'Customers',
  'Suppliers',
  'Reports',
  'Branches',
  'Employees',
  'Settings',
];

export function UsersRolesTab() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: getRolesApi,
  });

  const resetForm = () => {
    setEditingRole(null);
    setRoleName('');
    setSelectedPerms([]);
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: createRoleApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setModalOpen(false);
      resetForm();
      toast.success('Role created');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to create role');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { name: string; permissions: string[] } }) =>
      updateRoleApi(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setModalOpen(false);
      resetForm();
      toast.success('Role updated');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to update role');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRoleApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.info('Role deleted');
    },
  });

  const roles = data?.roles ?? [];

  const togglePerm = (perm: string) => {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (r: Role) => {
    setEditingRole(r);
    setRoleName(r.name);
    setSelectedPerms(r.permissions);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!roleName.trim()) {
      setFormError('Role name is required.');
      return;
    }
    const payload = { name: roleName.trim(), permissions: selectedPerms };
    if (editingRole) {
      updateMutation.mutate({ id: editingRole.id, input: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>Roles</h2>
          <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
            Create custom roles and assign module permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="btn-primary"
          style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
        >
          <Plus size={15} /> Create Role
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.85rem' }}>
        <StatCard label="Total Roles" value={roles.length} icon={Shield} iconBg="#eff6ff" iconColor="#2563eb" />
        <StatCard label="Available Permissions" value={AVAILABLE_PERMISSIONS.length} icon={Shield} iconBg="#f5f3ff" iconColor="#6d28d9" />
      </div>

      {isLoading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
          Loading roles...
        </div>
      ) : roles.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem', border: '1px dashed #cbd5e1', borderRadius: '12px' }}>
          No roles created yet. Click &ldquo;+ Create Role&rdquo; to add your first role.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.85rem' }}>
          {roles.map((r) => (
            <div key={r.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.95rem', backgroundColor: '#fafafa' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>{r.name}</span>
                <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                  <button type="button" onClick={() => openEditModal(r)} aria-label={`Edit ${r.name}`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6d28d9', padding: '0.2rem' }}>
                    <Pencil size={14} />
                  </button>
                  <button type="button" onClick={() => deleteMutation.mutate(r.id)} aria-label={`Delete ${r.name}`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', padding: '0.2rem' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {r.permissions.length === 0 ? (
                  <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>No permissions assigned</span>
                ) : (
                  r.permissions.map((p) => (
                    <span key={p} style={{ padding: '0.15rem 0.5rem', borderRadius: '6px', backgroundColor: '#f5f3ff', color: '#6d28d9', fontSize: '0.72rem', fontWeight: 600 }}>
                      {p}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '480px', backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.4rem', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.8rem', borderBottom: '1px solid #f1f5f9' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#0f172a' }}>
                {editingRole ? 'Edit Role' : 'Create Role'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}>
                <X size={16} />
              </button>
            </div>
            {formError && (
              <div style={{ marginBottom: '0.85rem', padding: '0.6rem 0.85rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.82rem' }}>
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Role Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  className="input-field"
                  placeholder="e.g. Store Manager"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                  Permissions
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.45rem', maxHeight: '200px', overflowY: 'auto' }}>
                  {AVAILABLE_PERMISSIONS.map((perm) => (
                    <label key={perm} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(perm)}
                        onChange={() => togglePerm(perm)}
                      />
                      {perm}
                    </label>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.3rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.55rem 0.95rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.55rem 1.2rem' }}>
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingRole
                      ? 'Save Changes'
                      : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
