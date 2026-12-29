import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  UserCheck,
  Clock,
  Shield,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  UserPlus,
  User,
  Mail,
  Phone,
  Store,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';
import { StatCard } from '../../../components/ui/StatCard';
import {
  createEmployeeApi,
  deleteEmployeeApi,
  getEmployeesApi,
  updateEmployeeApi,
  type CreateEmployeeInput,
  type Employee,
} from '../api/employees.api';
import { toast } from '../../../stores/toast.store';
import { useBranchStore } from '../../../stores/branch.store';

const ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  Admin: { bg: '#f5f3ff', color: '#6d28d9' },
  Manager: { bg: '#eff6ff', color: '#2563eb' },
  Sales: { bg: '#f5f3ff', color: '#7c3aed' },
  Inventory: { bg: '#fff7ed', color: '#ea580c' },
  Purchases: { bg: '#eff6ff', color: '#0284c7' },
  'POS Cashier': { bg: '#fdf2f8', color: '#db2777' },
};

const AVATAR_BG = ['#ede9fe', '#dbeafe', '#ffedd5', '#dcfce7', '#fce7f3'];
const AVATAR_FG = ['#6d28d9', '#2563eb', '#ea580c', '#16a34a', '#db2777'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EmployeesPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('Sales');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'Active' | 'On Leave' | 'Inactive'>('Active');
  const branches = useBranchStore((s) => s.branches);
  const activeBranch = useBranchStore((s) => s.activeBranch);
  const [branchId, setBranchId] = useState(activeBranch?.id ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['employees'],
    queryFn: getEmployeesApi,
  });

  const resetForm = () => {
    setEditingEmployee(null);
    setName('');
    setRole('Sales');
    setEmail('');
    setPhone('');
    setPassword('');
    setStatus('Active');
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateEmployeeInput) => createEmployeeApi(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setModalOpen(false);
      resetForm();
      toast.success('Employee added');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to add employee');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<CreateEmployeeInput> }) =>
      updateEmployeeApi(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setModalOpen(false);
      resetForm();
      toast.success('Employee updated');
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Failed to update employee');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEmployeeApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.info('Employee removed');
    },
  });

  const employees = data?.employees ?? [];
  const rolesList = [...new Set(employees.map((e) => e.role))];

  const filtered = employees.filter((e) => {
    const matchesRole = roleFilter === 'all' || e.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      e.name.toLowerCase().includes(q) ||
      e.employeeCode.toLowerCase().includes(q) ||
      (e.email ?? '').toLowerCase().includes(q);
    return matchesRole && matchesStatus && matchesSearch;
  });

  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setName(emp.name);
    setRole(emp.role);
    setEmail(emp.email ?? '');
    setPhone(emp.phone ?? '');
    setStatus(emp.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Employee name is required.');
      return;
    }
    const payload: CreateEmployeeInput = {
      name: name.trim(),
      role,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      ...(!editingEmployee && password.trim() ? { password: password.trim() } : {}),
      status,
    };
    if (editingEmployee) {
      updateMutation.mutate({ id: editingEmployee.id, input: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const columns: Column<Employee>[] = [
    {
      key: 'name',
      header: 'Employee',
      render: (emp) => {
        const idx = emp.name.charCodeAt(0) % AVATAR_BG.length;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '999px',
                backgroundColor: AVATAR_BG[idx],
                color: AVATAR_FG[idx],
                fontSize: '0.74rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {getInitials(emp.name)}
            </div>
            <span style={{ fontWeight: 600, color: '#111827' }}>{emp.name}</span>
          </div>
        );
      },
    },
    {
      key: 'employeeCode',
      header: 'Employee ID',
      render: (emp) => <span style={{ color: '#4b5563', fontWeight: 500 }}>{emp.employeeCode}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (emp) => {
        const rc = ROLE_COLORS[emp.role] ?? { bg: '#f1f5f9', color: '#475569' };
        return (
          <span
            style={{
              padding: '0.2rem 0.65rem',
              borderRadius: '999px',
              backgroundColor: rc.bg,
              color: rc.color,
              fontSize: '0.75rem',
              fontWeight: 600,
            }}
          >
            {emp.role}
          </span>
        );
      },
    },
    {
      key: 'email',
      header: 'Email',
      render: (emp) => <span style={{ color: '#4b5563' }}>{emp.email || '—'}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (emp) => <span style={{ color: '#4b5563' }}>{emp.phone || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (emp) => {
        const isActive = emp.status === 'Active';
        const isLeave = emp.status === 'On Leave';
        return (
          <span
            style={{
              padding: '0.2rem 0.65rem',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              backgroundColor: isActive ? '#dcfce7' : isLeave ? '#ffedd5' : '#f1f5f9',
              color: isActive ? '#15803d' : isLeave ? '#c2410c' : '#475569',
            }}
          >
            {emp.status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (emp) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <button
            type="button"
            onClick={() => openEditModal(emp)}
            aria-label={`Edit ${emp.name}`}
            style={{ background: '#f5f3ff', border: 'none', borderRadius: '6px', cursor: 'pointer', color: '#6d28d9', padding: '0.3rem' }}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(emp.id)}
            aria-label={`Delete ${emp.name}`}
            style={{ background: '#fef2f2', border: 'none', borderRadius: '6px', cursor: 'pointer', color: '#dc2626', padding: '0.3rem' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const activeCount = employees.filter((e) => e.status === 'Active').length;
  const leaveCount = employees.filter((e) => e.status === 'On Leave').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader
        section="Employees"
        page="Employees"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search employees..."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Employees
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Manage your team members, roles, and access permissions.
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
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
        <StatCard label="Total Employees" value={employees.length} icon={Users} iconBg="#f5f3ff" iconColor="#6d28d9" />
        <StatCard label="Active Employees" value={activeCount} icon={UserCheck} iconBg="#f0fdf4" iconColor="#16a34a" />
        <StatCard label="On Leave" value={leaveCount} icon={Clock} iconBg="#fff7ed" iconColor="#ea580c" />
        <StatCard label="Roles" value={rolesList.length} icon={Shield} iconBg="#eff6ff" iconColor="#2563eb" />
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search employees by name, email or ID..."
            className="input-field"
            style={{ paddingLeft: '2.35rem' }}
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="input-field"
          style={{ width: '160px' }}
        >
          <option value="all">All Roles</option>
          {['Admin', 'Manager', 'Sales', 'Inventory', 'Purchases', 'POS Cashier'].map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field"
          style={{ width: '150px' }}
        >
          <option value="all">All Status</option>
          <option value="Active">Active</option>
          <option value="On Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <DataTable<Employee>
        columns={columns}
        data={paginated}
        keyExtractor={(e) => e.id}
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
              maxWidth: '620px',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserPlus size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                    {editingEmployee ? 'Edit Employee' : 'Add Employee'}
                  </h3>
                  <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Create a new employee account.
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
                    Full Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: '2.3rem' }}
                      placeholder="Enter full name"
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Email <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="email"
                      required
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
                    Role <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Shield size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }}>
                      <option value="Admin">Admin</option>
                      <option value="Manager">Manager</option>
                      <option value="Sales">Sales</option>
                      <option value="Inventory">Inventory</option>
                      <option value="Purchases">Purchases</option>
                      <option value="POS Cashier">POS Cashier</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Branch <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Store size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }}>
                      {branches.length === 0 ? (
                        <option value="">Main Branch</option>
                      ) : (
                        branches.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
                {!editingEmployee && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                      Portal Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field"
                      placeholder="Default: Employee@123"
                    />
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.5rem' }}>
                    Status
                  </label>
                  <button
                    type="button"
                    onClick={() => setStatus((prev) => (prev === 'Active' ? 'Inactive' : 'Active'))}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: '40px',
                        height: '22px',
                        borderRadius: '999px',
                        backgroundColor: status === 'Active' ? '#6d28d9' : '#cbd5e1',
                        position: 'relative',
                        transition: 'background-color 0.15s ease',
                        display: 'inline-block',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          left: status === 'Active' ? '20px' : '2px',
                          width: '18px',
                          height: '18px',
                          borderRadius: '999px',
                          backgroundColor: '#ffffff',
                          transition: 'left 0.15s ease',
                        }}
                      />
                    </span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0f172a' }}>
                      {status}
                    </span>
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.4rem', paddingTop: '0.85rem', borderTop: '1px solid #f1f5f9' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.55rem 1.05rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.55rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Plus size={15} />
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingEmployee
                      ? 'Save Changes'
                      : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
