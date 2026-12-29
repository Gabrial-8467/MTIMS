import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Package, Plus, Minus, Trash2, X, Search } from 'lucide-react';
import type { Product } from '../../products/types/product.types';
import type { CreatePurchaseInput, Purchase } from '../api/purchases.api';
import { getSuppliersApi } from '../../suppliers/api/suppliers.api';
import { getTaxConfigApi } from '../../settings/api/tax.api';
import { formatCurrency } from '../../../lib/currency';

interface PurchaseDraftItem {
  product: Product;
  quantity: number | '';
  unitCost: number;
  taxRate: number;
}

interface CreatePurchaseModalProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  currency: string;
  nextSequence: number;
  editingPurchase?: Purchase | null;
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (input: CreatePurchaseInput) => void;
}

function formatOrderNumber(prefix: 'PUR' | 'INV', dateStr: string, seq?: number): string {
  const year = (dateStr || '').slice(0, 4) || String(new Date().getFullYear());
  const day = (dateStr || '').slice(8, 10) || String(new Date().getDate()).padStart(2, '0');
  const safeSeq = Number.isFinite(seq) && (seq as number) > 0 ? Math.floor(seq as number) : 1;
  return `${prefix}${year}${day}${String(safeSeq).padStart(2, '0')}`;
}

export function CreatePurchaseModal({
  open,
  onClose,
  products,
  currency,
  nextSequence,
  editingPurchase,
  isSubmitting,
  error,
  onSubmit,
}: CreatePurchaseModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const { data: suppliersData } = useQuery({
    queryKey: ['suppliers'],
    queryFn: getSuppliersApi,
    enabled: open,
  });
  const suppliers = suppliersData?.suppliers ?? [];

  const { data: taxConfigData } = useQuery({
    queryKey: ['tax-config'],
    queryFn: getTaxConfigApi,
    enabled: open,
  });
  const taxEnabled = taxConfigData?.setting?.enableTaxOnPurchases !== false;
  const defaultPurchaseTaxRate =
    taxEnabled
      ? (taxConfigData?.rates ?? []).find(
          (r) => r.id === taxConfigData?.setting?.defaultTaxRateId && r.isActive,
        )?.rate ?? 0
      : 0;

  const [supplierName, setSupplierName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(today);
  const [referenceNo, setReferenceNo] = useState(() => formatOrderNumber('PUR', today, nextSequence));
  const [invoiceNo, setInvoiceNo] = useState(() => formatOrderNumber('INV', today, nextSequence));
  const [expectedDelivery, setExpectedDelivery] = useState(today);
  const [paymentTerm, setPaymentTerm] = useState('Net 30');
  const [status, setStatus] = useState<'received' | 'pending' | 'cancelled'>('received');
  const [notes, setNotes] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [items, setItems] = useState<PurchaseDraftItem[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingPurchase) {
      setSupplierName(editingPurchase.supplierName);
      setReferenceNo(editingPurchase.reference);
      setInvoiceNo(editingPurchase.invoiceNo ?? '');
      setPurchaseDate(editingPurchase.purchaseDate ? editingPurchase.purchaseDate.slice(0, 10) : today);
      setExpectedDelivery(editingPurchase.expectedDelivery ? editingPurchase.expectedDelivery.slice(0, 10) : today);
      setPaymentTerm(editingPurchase.paymentTerm || 'Net 30');
      setStatus(editingPurchase.status);
      setNotes(editingPurchase.notes ?? '');
      setItems(
        editingPurchase.items.map((i) => ({
          product:
            products.find((p) => p.id === i.productId) ??
            ({
              id: i.productId,
              name: i.product.name,
              sku: i.product.sku,
              costPrice: i.unitCost,
              sellingPrice: i.unitCost,
              stock: 0,
              minStock: 0,
            } as Product),
          quantity: i.quantity,
          unitCost: i.unitCost,
          taxRate: i.taxRate ?? 0,
        })),
      );
    } else {
      setSupplierName(suppliers[0]?.name ?? '');
      setReferenceNo(formatOrderNumber('PUR', today, nextSequence));
      setInvoiceNo(formatOrderNumber('INV', today, nextSequence));
      setStatus('received');
      setNotes('');
      setItems([]);
    }
    setLocalError(null);
  }, [open, editingPurchase, nextSequence, products, today]);

  if (!open) return null;

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(productSearch.toLowerCase()),
  );

  const handleAddProduct = (idToAdd?: string) => {
    const targetId = idToAdd ?? selectedProductId;
    if (!targetId) return;
    const product = products.find((p) => p.id === targetId);
    if (!product) return;

    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: (Number(i.quantity) || 0) + 1 }
            : i,
        );
      }
      return [...prev, { product, quantity: '', unitCost: product.costPrice, taxRate: defaultPurchaseTaxRate }];
    });
    setSelectedProductId('');
    setLocalError(null);
  };

  const updateItem = (productId: string, patch: Partial<PurchaseDraftItem>) => {
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, ...patch } : i)),
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const subtotal = items.reduce((sum, i) => sum + i.unitCost * (Number(i.quantity) || 0), 0);
  const totalTax = items.reduce(
    (sum, i) => sum + (i.unitCost * (Number(i.quantity) || 0) * i.taxRate) / 100,
    0,
  );
  const grandTotal = subtotal + totalTax;

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!supplierName.trim()) {
      setLocalError('Supplier name is required.');
      return;
    }
    if (items.length === 0) {
      setLocalError('Please add at least one product.');
      return;
    }

    if (items.some((i) => !i.quantity || Number(i.quantity) < 1)) {
      setLocalError('Please enter a valid quantity (at least 1) for all products.');
      return;
    }

    onSubmit({
      reference: referenceNo.trim() || undefined,
      invoiceNo: invoiceNo.trim() || undefined,
      supplierName: supplierName.trim(),
      purchaseDate: purchaseDate || undefined,
      expectedDelivery: expectedDelivery || undefined,
      paymentTerm,
      notes: notes.trim() || undefined,
      status,
      items: items.map((i) => ({
        productId: i.product.id,
        quantity: Number(i.quantity),
        unitCost: i.unitCost,
        taxRate: i.taxRate,
      })),
    });
  };

  const displayError = localError || error;

  return (
    <div
      onClick={onClose}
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
          maxWidth: '880px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.3)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: '#f5f3ff',
                border: '1px solid #ddd6fe',
                color: '#6d28d9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Package size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                {editingPurchase ? 'Edit Purchase' : 'Create Purchase'}
              </h2>
              <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                Add a new purchase order and receive stock.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#64748b',
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Stepper */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem',
            padding: '0.75rem 1.5rem',
            backgroundColor: '#fafafa',
            borderBottom: '1px solid #f1f5f9',
            fontSize: '0.8rem',
            fontWeight: 600,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#6d28d9' }}>
            <span style={{ width: '22px', height: '22px', borderRadius: '999px', backgroundColor: '#6d28d9', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem' }}>
              1
            </span>
            Purchase Details
          </span>
          <span style={{ width: '48px', height: '2px', backgroundColor: items.length > 0 ? '#6d28d9' : '#e2e8f0' }} />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: items.length > 0 ? '#6d28d9' : '#64748b' }}>
            <span style={{ width: '22px', height: '22px', borderRadius: '999px', backgroundColor: items.length > 0 ? '#6d28d9' : '#e2e8f0', color: items.length > 0 ? '#fff' : '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem' }}>
              2
            </span>
            Add Products
          </span>
          <span style={{ width: '48px', height: '2px', backgroundColor: '#e2e8f0' }} />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#64748b' }}>
            <span style={{ width: '22px', height: '22px', borderRadius: '999px', backgroundColor: '#e2e8f0', color: '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem' }}>
              3
            </span>
            Review &amp; Save
          </span>
        </div>

        <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <style>{`
            .purchase-modal-scroll::-webkit-scrollbar {
              width: 6px;
              height: 6px;
            }
            .purchase-modal-scroll::-webkit-scrollbar-track {
              background: transparent;
            }
            .purchase-modal-scroll::-webkit-scrollbar-thumb {
              background: #cbd5e1;
              border-radius: 999px;
            }
            .purchase-modal-scroll::-webkit-scrollbar-thumb:hover {
              background: #94a3b8;
            }
          `}</style>
          <div
            className="purchase-modal-scroll"
            style={{
              padding: '1.15rem 1.5rem',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              scrollbarWidth: 'thin',
              scrollbarColor: '#cbd5e1 transparent',
            }}
          >
            {displayError && (
              <div style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.82rem', fontWeight: 500 }}>
                {displayError}
              </div>
            )}

            {/* Purchase Details Card */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Supplier <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select a supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                  {supplierName && !suppliers.some((s) => s.name === supplierName) && (
                    <option value={supplierName}>{supplierName}</option>
                  )}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Purchase Date <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#334155' }}>
                    Reference No.
                  </label>
                  <button
                    type="button"
                    onClick={() => setReferenceNo(formatOrderNumber('PUR', purchaseDate || today, nextSequence))}
                    style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.7rem', fontWeight: 600, color: '#6d28d9', cursor: 'pointer' }}
                  >
                    Auto-generate
                  </button>
                </div>
                <input
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  className="input-field"
                  placeholder="e.g. PUR-12345"
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#334155' }}>
                    Invoice No.
                  </label>
                  <button
                    type="button"
                    onClick={() => setInvoiceNo(formatOrderNumber('INV', purchaseDate || today, nextSequence))}
                    style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.7rem', fontWeight: 600, color: '#6d28d9', cursor: 'pointer' }}
                  >
                    Auto-generate
                  </button>
                </div>
                <input
                  type="text"
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  className="input-field"
                  placeholder="e.g. INV-78952"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Expected Delivery
                </label>
                <input
                  type="date"
                  value={expectedDelivery}
                  onChange={(e) => setExpectedDelivery(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Payment Term
                </label>
                <select
                  value={paymentTerm}
                  onChange={(e) => setPaymentTerm(e.target.value)}
                  className="input-field"
                >
                  <option value="Net 30">Net 30</option>
                  <option value="Net 15">Net 15</option>
                  <option value="Due on Receipt">Due on Receipt</option>
                  <option value="Net 60">Net 60</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                  Order Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'received' | 'pending' | 'cancelled')}
                  className="input-field"
                >
                  <option value="received">Received (Restock Now)</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Products Card */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>
                  <Package size={17} color="#6d28d9" />
                  Products ({items.length})
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, justifyContent: 'flex-end' }}>
                  <div style={{ position: 'relative', maxWidth: '240px', flex: 1 }}>
                    <Search size={14} style={{ position: 'absolute', left: '0.7rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Filter products..."
                      className="input-field"
                      style={{ paddingLeft: '2rem', fontSize: '0.8rem', paddingTop: '0.4rem', paddingBottom: '0.4rem' }}
                    />
                  </div>
                  <select
                    value={selectedProductId}
                    onChange={(e) => handleAddProduct(e.target.value)}
                    className="input-field"
                    style={{ maxWidth: '220px', fontSize: '0.8rem', paddingTop: '0.4rem', paddingBottom: '0.4rem' }}
                  >
                    <option value="">+ Select product to add</option>
                    {filteredProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {items.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.82rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
                  Select a product above to add it to this purchase order.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                        <th style={{ padding: '0.45rem 0.5rem' }}>#</th>
                        <th style={{ padding: '0.45rem 0.5rem' }}>Product</th>
                        <th style={{ padding: '0.45rem 0.5rem' }}>SKU</th>
                        <th style={{ padding: '0.45rem 0.5rem' }}>Qty</th>
                        <th style={{ padding: '0.45rem 0.5rem' }}>Unit Cost</th>
                        <th style={{ padding: '0.45rem 0.5rem' }}>Tax</th>
                        <th style={{ padding: '0.45rem 0.5rem' }}>Total</th>
                        <th style={{ padding: '0.45rem 0.5rem', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => {
                        const qtyNum = Number(item.quantity) || 0;
                        const lineTotal = item.unitCost * qtyNum * (1 + item.taxRate / 100);
                        return (
                          <tr key={item.product.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.55rem 0.5rem', color: '#64748b' }}>{idx + 1}</td>
                            <td style={{ padding: '0.55rem 0.5rem', fontWeight: 600, color: '#0f172a' }}>{item.product.name}</td>
                            <td style={{ padding: '0.55rem 0.5rem', color: '#64748b' }}>{item.product.sku}</td>
                            <td style={{ padding: '0.55rem 0.5rem' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
                                <button
                                  type="button"
                                  onClick={() => updateItem(item.product.id, { quantity: Math.max(1, qtyNum - 1) })}
                                  style={{ padding: '0.2rem 0.4rem', border: 'none', background: '#f8fafc', cursor: 'pointer', color: '#475569' }}
                                >
                                  <Minus size={12} />
                                </button>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="1"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const digits = e.target.value.replace(/\D/g, '');
                                    if (!digits) {
                                      updateItem(item.product.id, { quantity: '' });
                                      return;
                                    }
                                    updateItem(item.product.id, { quantity: Math.max(1, parseInt(digits, 10)) });
                                  }}
                                  aria-label={`Quantity for ${item.product.name}`}
                                  style={{
                                    width: '44px',
                                    textAlign: 'center',
                                    border: 'none',
                                    outline: 'none',
                                    fontWeight: 600,
                                    fontSize: '0.8rem',
                                    padding: '0.15rem 0.2rem',
                                    backgroundColor: '#ffffff',
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => updateItem(item.product.id, { quantity: qtyNum + 1 })}
                                  style={{ padding: '0.2rem 0.4rem', border: 'none', background: '#f8fafc', cursor: 'pointer', color: '#475569' }}
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            </td>
                            <td style={{ padding: '0.55rem 0.5rem' }}>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.unitCost}
                                onChange={(e) => updateItem(item.product.id, { unitCost: Math.max(0, Number(e.target.value) || 0) })}
                                style={{ width: '78px', padding: '0.25rem 0.45rem', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}
                              />
                            </td>
                            <td style={{ padding: '0.55rem 0.5rem' }}>
                              <select
                                value={taxEnabled ? item.taxRate : 0}
                                disabled={!taxEnabled}
                                onChange={(e) => updateItem(item.product.id, { taxRate: Number(e.target.value) })}
                                style={{ padding: '0.25rem 0.4rem', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}
                              >
                                <option value={0}>0%</option>
                                {(taxConfigData?.rates ?? []).map((r) => (
                                  <option key={r.id} value={r.rate}>
                                    {r.name} ({r.rate}%)
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td style={{ padding: '0.55rem 0.5rem', fontWeight: 700, color: '#0f172a' }}>
                              {formatCurrency(lineTotal, currency)}
                            </td>
                            <td style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={() => removeItem(item.product.id)}
                                style={{ padding: '0.3rem', borderRadius: '6px', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Notes + Totals */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '1rem' }}>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.85rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes (e.g., delivery instructions, terms, etc.)"
                  className="input-field"
                  style={{ resize: 'vertical', fontSize: '0.8rem' }}
                />
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.9rem 1.1rem', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.4rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#475569' }}>
                  <span>Subtotal</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{formatCurrency(subtotal, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#475569' }}>
                  <span>Tax</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{formatCurrency(totalTax, currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>Total Amount</span>
                  <span style={{ fontSize: '1.2rem', fontWeight: 800, color: '#6d28d9' }}>{formatCurrency(grandTotal, currency)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '0.95rem 1.5rem', backgroundColor: '#fafafa', borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#334155', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
              style={{ width: 'auto', padding: '0.55rem 1.35rem', fontSize: '0.84rem' }}
            >
              {isSubmitting ? 'Saving...' : editingPurchase ? 'Save Changes' : 'Create Purchase'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
