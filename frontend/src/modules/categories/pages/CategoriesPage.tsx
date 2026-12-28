import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import {
  Plus,
  Trash2,
  Tag,
  Pencil,
  X,
  Layers,
  FolderOpen,
  Download,
  Upload,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  bulkImportCategoriesApi,
  createCategoryApi,
  deleteCategoryApi,
  getCategoriesApi,
  updateCategoryApi,
  type Category,
} from '../api/categories.api';
import { PageHeader } from '../../../components/layout/PageHeader';
import { DataTable, type Column } from '../../../components/data-table/DataTable';

type CategoryFilter = 'all' | 'active' | 'empty';

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CategoryFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc' | 'most_products'>('name_asc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importValidRows, setImportValidRows] = useState<Array<{ name: string }>>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccessCount, setImportSuccessCount] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategoriesApi,
  });

  const createMutation = useMutation({
    mutationFn: (catName: string) => createCategoryApi(catName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setModalOpen(false);
      setName('');
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, catName }: { id: string; catName: string }) =>
      updateCategoryApi(id, catName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setModalOpen(false);
      setEditingCategory(null);
      setName('');
      setFormError(null);
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategoryApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const importMutation = useMutation({
    mutationFn: (items: Array<{ name: string }>) => bulkImportCategoriesApi(items),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setImportSuccessCount(res.count);
      setImportValidRows([]);
    },
  });

  const openCreateModal = () => {
    setEditingCategory(null);
    setName('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setFormError(null);
    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, catName: name.trim() });
    } else {
      createMutation.mutate(name.trim());
    }
  };

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredCategories.map((c) => ({
        Category: c.name,
        'Products Count': c._count?.products ?? 0,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Categories');
    XLSX.writeFile(wb, 'categories.xlsx');
  };

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([{ Name: 'Electronics' }, { Name: 'Accessories' }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Categories');
    XLSX.writeFile(wb, 'categories-template.xlsx');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportSuccessCount(null);
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);

    const valid: Array<{ name: string }> = [];
    const errors: string[] = [];

    rows.forEach((row, idx) => {
      const catName = String(row.Name ?? row.name ?? row.Category ?? row.category ?? '').trim();
      if (!catName) {
        errors.push(`Row ${idx + 2}: Missing category name`);
        return;
      }
      valid.push({ name: catName });
    });

    setImportValidRows(valid);
    setImportErrors(errors);
  };

  const allCategories = data?.categories ?? [];
  const withProductsCount = allCategories.filter((c) => (c._count?.products ?? 0) > 0).length;
  const emptyCount = allCategories.length - withProductsCount;

  const filteredCategories = allCategories
    .filter((c) => {
      if (!c.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
      const count = c._count?.products ?? 0;
      if (statusFilter === 'active' && count <= 0) return false;
      if (statusFilter === 'empty' && count > 0) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'most_products') return (b._count?.products ?? 0) - (a._count?.products ?? 0);
      return a.name.localeCompare(b.name);
    });

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const paginatedCategories = filteredCategories.slice(startIndex, startIndex + rowsPerPage);

  const columns: Column<Category>[] = [
    {
      key: 'select',
      header: '',
      render: (cat) => <input type="checkbox" aria-label={`Select ${cat.name}`} />,
    },
    {
      key: 'name',
      header: 'Category',
      render: (cat) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              backgroundColor: '#f5f3ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#6d28d9',
              flexShrink: 0,
            }}
          >
            <Tag size={16} />
          </div>
          <span style={{ fontWeight: 600, color: '#111827' }}>{cat.name}</span>
        </div>
      ),
    },
    {
      key: 'products',
      header: 'Products',
      render: (cat) => (
        <span style={{ padding: '0.22rem 0.65rem', borderRadius: '999px', backgroundColor: '#ede9fe', color: '#6d28d9', fontSize: '0.78rem', fontWeight: 600 }}>
          {cat._count?.products ?? 0} products
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (cat) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => openEditModal(cat)}
            aria-label={`Edit ${cat.name}`}
            style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#f5f3ff', color: '#6d28d9', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(cat.id)}
            aria-label={`Delete ${cat.name}`}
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
        page="Categories"
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search categories..."
      />

      {/* Page Header + Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
            Categories
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
            Organize and manage product categories across your store.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFile}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={() => {
              setImportValidRows([]);
              setImportErrors([]);
              setImportSuccessCount(null);
              setImportModalOpen(true);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.58rem 0.95rem',
              backgroundColor: '#ffffff',
              border: '1px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: '#374151',
              cursor: 'pointer',
            }}
          >
            <Download size={15} /> Import
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.58rem 0.95rem',
              backgroundColor: '#ffffff',
              border: '1px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: '#374151',
              cursor: 'pointer',
            }}
          >
            <Upload size={15} /> Export
          </button>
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
            <Plus size={16} /> Add Category
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
        {[
          { label: 'Total Categories', value: allCategories.length, icon: Tag, iconBg: '#ede9fe', iconColor: '#6d28d9' },
          { label: 'Active Categories', value: withProductsCount, icon: Layers, iconBg: '#dcfce7', iconColor: '#16a34a' },
          { label: 'Empty Categories', value: emptyCount, icon: FolderOpen, iconBg: '#ffedd5', iconColor: '#ea580c' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '1rem 1.15rem',
                border: '1px solid #eef2ff',
                boxShadow: '0 4px 16px -4px rgba(15, 23, 42, 0.04)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
              }}
            >
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '999px',
                  backgroundColor: card.iconBg,
                  color: card.iconColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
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

      {/* Filter & Search Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #eef2ff',
          padding: '0.85rem 1.15rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {[
            { id: 'all' as const, label: `All Categories (${allCategories.length})` },
            { id: 'active' as const, label: `With Products (${withProductsCount})` },
            { id: 'empty' as const, label: `Empty (${emptyCount})` },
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ position: 'relative', width: '220px' }}>
            <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search categories..."
              className="input-field"
              style={{ paddingLeft: '2.15rem', height: '34px', fontSize: '0.82rem' }}
            />
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              border: filtersOpen ? '1px solid #7c3aed' : '1px solid #e5e7eb',
              backgroundColor: filtersOpen ? '#f5f3ff' : '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: filtersOpen ? '#6d28d9' : '#374151',
              cursor: 'pointer',
            }}
          >
            <SlidersHorizontal size={14} /> Filters
          </button>
        </div>
      </div>

      {filtersOpen && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '0.75rem 1.15rem',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
            fontSize: '0.82rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ color: '#4b5563', fontWeight: 600 }}>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="input-field"
              style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
            >
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
              <option value="most_products">Most Products</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setSortBy('name_asc');
              setStatusFilter('all');
              setSearch('');
            }}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#6d28d9', fontWeight: 600, cursor: 'pointer', fontSize: '0.82rem' }}
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Table */}
      <DataTable
        columns={columns}
        data={paginatedCategories}
        keyExtractor={(c) => c.id}
        isLoading={isLoading}
        emptyState={
          <div>
            <Tag size={28} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
            <div>No categories found. Click &ldquo;Add Category&rdquo; to create one.</div>
          </div>
        }
        page={safePage}
        rowsPerPage={rowsPerPage}
        totalCount={filteredCategories.length}
        onPageChange={setPage}
        onRowsPerPageChange={(n) => {
          setRowsPerPage(n);
          setPage(1);
        }}
      />

      {/* Import Categories Modal */}
      {importModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '520px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Import Categories</h2>
              <button type="button" onClick={() => setImportModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
              <span style={{ fontSize: '0.84rem', color: '#4b5563' }}>Need a template?</span>
              <button type="button" onClick={handleDownloadTemplate} style={{ background: 'none', border: 'none', color: '#6d28d9', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}>
                Download Template (.xlsx)
              </button>
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              style={{ border: '1.5px dashed #c4b5fd', backgroundColor: '#f5f3ff', borderRadius: '12px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer' }}
            >
              <Upload size={24} color="#6d28d9" style={{ marginBottom: '0.4rem' }} />
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#111827' }}>Click to upload Excel or CSV file</div>
              <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '0.2rem' }}>Supports .xlsx, .xls, .csv</div>
            </div>

            {importSuccessCount !== null && (
              <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', backgroundColor: '#dcfce7', color: '#15803d', fontSize: '0.86rem', fontWeight: 600 }}>
                Successfully imported {importSuccessCount} categories!
              </div>
            )}

            {importErrors.length > 0 && (
              <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: '0.8rem', maxHeight: '100px', overflowY: 'auto' }}>
                {importErrors.map((err, i) => (
                  <div key={i}>{err}</div>
                ))}
              </div>
            )}

            {importValidRows.length > 0 && (
              <div style={{ padding: '0.65rem 0.85rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e5e7eb', fontSize: '0.82rem' }}>
                <strong>{importValidRows.length}</strong> valid categories ready to import.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" onClick={() => setImportModalOpen(false)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                Close
              </button>
              {importValidRows.length > 0 && (
                <button
                  type="button"
                  disabled={importMutation.isPending}
                  onClick={() => importMutation.mutate(importValidRows)}
                  className="btn-primary"
                  style={{ width: 'auto', padding: '0.6rem 1.25rem' }}
                >
                  {importMutation.isPending ? 'Importing...' : `Import ${importValidRows.length} Categories`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Category Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div style={{ marginBottom: '0.85rem', padding: '0.6rem 0.75rem', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.82rem' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Electronics"
                  className="input-field"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 500 }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="btn-primary"
                  style={{ width: 'auto', padding: '0.6rem 1.25rem' }}
                >
                  {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
