import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Save } from 'lucide-react';
import { getRolesApi, updateRoleApi } from '../../roles/api/roles.api';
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

export function PermissionsTab() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: getRolesApi,
  });

  const roles = data?.roles ?? [];
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [perms, setPerms] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedRoleId && roles.length > 0) {
      setSelectedRoleId(roles[0].id);
      setPerms(roles[0].permissions);
    }
  }, [roles, selectedRoleId]);

  const handleSelectRole = (id: string) => {
    setSelectedRoleId(id);
    const found = roles.find((r) => r.id === id);
    setPerms(found?.permissions ?? []);
  };

  const togglePerm = (p: string) => {
    setPerms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const saveMutation = useMutation({
    mutationFn: () => updateRoleApi(selectedRoleId, { permissions: perms }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Permissions updated');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update permissions');
    },
  });

  if (isLoading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading roles...</div>;
  }

  if (roles.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', border: '1px dashed #cbd5e1', borderRadius: '12px' }}>
        Create a role in the Roles tab first to assign permissions.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={19} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>Assign Permissions</h2>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
              Select a role and toggle module access permissions.
            </p>
          </div>
        </div>

        <select
          value={selectedRoleId}
          onChange={(e) => handleSelectRole(e.target.value)}
          className="input-field"
          style={{ width: '220px', fontWeight: 600 }}
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.65rem' }}>
        {AVAILABLE_PERMISSIONS.map((p) => {
          const checked = perms.includes(p);
          return (
            <label
              key={p}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: checked ? '1px solid #c4b5fd' : '1px solid #e2e8f0',
                backgroundColor: checked ? '#f5f3ff' : '#ffffff',
                fontSize: '0.84rem',
                fontWeight: checked ? 600 : 500,
                color: checked ? '#6d28d9' : '#334155',
                cursor: 'pointer',
              }}
            >
              <input type="checkbox" checked={checked} onChange={() => togglePerm(p)} />
              {p}
            </label>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          disabled={!selectedRoleId || saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
          className="btn-primary"
          style={{ width: 'auto', padding: '0.55rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem' }}
        >
          <Save size={15} />
          {saveMutation.isPending ? 'Saving...' : 'Save Permissions'}
        </button>
      </div>
    </div>
  );
}
