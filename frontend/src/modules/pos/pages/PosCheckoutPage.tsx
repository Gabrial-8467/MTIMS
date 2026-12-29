import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  ScanBarcode,
  Plus,
  Minus,
  Trash2,
  User,
  Tag,
  Pause,
  ArrowRight,
  Banknote,
  CreditCard,
  Smartphone,
  X,
  Play,
  Phone,
  Mail,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { getProductsApi } from '../../products/api/products.api';
import { getCategoriesApi } from '../../categories/api/categories.api';
import { createSaleApi } from '../../sales/api/sales.api';
import { createCustomerApi, getCustomersApi } from '../../customers/api/customers.api';
import { getTaxConfigApi } from '../../settings/api/tax.api';
import { toast } from '../../../stores/toast.store';
import type { Product } from '../../products/types/product.types';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';

interface CartItem {
  product: Product;
  quantity: number;
}

interface HeldOrder {
  id: string;
  customerName: string;
  items: CartItem[];
  discount: number;
  heldAt: string;
}

const POS_COUPONS: Record<string, { type: 'percent' | 'fixed'; value: number; label: string }> = {
  SAVE10: { type: 'percent', value: 10, label: '10% off' },
  SAVE20: { type: 'percent', value: 20, label: '20% off' },
  FLAT50: { type: 'fixed', value: 50, label: '50 off' },
  WELCOME5: { type: 'fixed', value: 5, label: '5 off' },
};

export function PosCheckoutPage() {
  const queryClient = useQueryClient();
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [heldModalOpen, setHeldModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi'>('cash');
  const [discount, setDiscount] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    type: 'percent' | 'fixed';
    value: number;
    label: string;
  } | null>(null);
  const [cartWidth, setCartWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('pos_cart_width'));
    return saved >= 320 && saved <= 720 ? saved : 450;
  });
  const searchRef = useRef<HTMLInputElement | null>(null);

  const startResizing = () => {
    const onMouseMove = (e: MouseEvent) => {
      const next = Math.min(720, Math.max(320, window.innerWidth - e.clientX));
      setCartWidth(next);
      localStorage.setItem('pos_cart_width', String(next));
    };
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const { data: productsData } = useQuery({
    queryKey: ['products', search],
    queryFn: () => getProductsApi(search || undefined),
  });
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategoriesApi,
  });

  const { data: customersData } = useQuery({
    queryKey: ['customers'],
    queryFn: getCustomersApi,
  });

  const { data: taxConfigData } = useQuery({
    queryKey: ['tax-config'],
    queryFn: getTaxConfigApi,
  });

  const customers = [
    'Walk-in Customer',
    ...(customersData?.customers ?? []).map((c) =>
      c.phone ? `${c.name} (${c.phone})` : c.name,
    ),
  ];

  const createCustomerMutation = useMutation({
    mutationFn: createCustomerApi,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      const label = res.customer.phone
        ? `${res.customer.name} (${res.customer.phone})`
        : res.customer.name;
      setCustomerName(label);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewCustomerEmail('');
      setAddCustomerOpen(false);
      toast.success(`Customer "${res.customer.name}" added`);
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to add customer');
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      for (const item of cart) {
        await createSaleApi({
          customerName: customerName.trim() || 'Walk-in Customer',
          productId: item.product.id,
          quantity: item.quantity,
          notes: `POS (${paymentMethod.toUpperCase()})`,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setCart([]);
      setDiscount(0);
      setCouponCode('');
      setAppliedCoupon(null);
      toast.success('Sale completed!');
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Failed to complete sale';
      toast.error(msg);
    },
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'F6') {
        e.preventDefault();
        setCart([]);
      } else if (e.key === 'F9' && cart.length > 0 && !checkoutMutation.isPending) {
        e.preventDefault();
        checkoutMutation.mutate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cart.length, checkoutMutation]);

  const products = (productsData?.products ?? []).filter((p) => {
    if (selectedCategory !== 'all' && p.category?.name !== selectedCategory) return false;
    return true;
  });
  const categories = categoriesData?.categories ?? [];

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.product.id === productId
            ? { ...c, quantity: Math.min(c.product.stock, Math.max(0, c.quantity + delta)) }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const subtotal = cart.reduce((sum, c) => sum + c.product.sellingPrice * c.quantity, 0);
  const couponDiscount = appliedCoupon
    ? appliedCoupon.type === 'percent'
      ? (subtotal * appliedCoupon.value) / 100
      : appliedCoupon.value
    : 0;
  const totalDiscount = Math.min(subtotal, discount + couponDiscount);
  const taxableAmount = Math.max(0, subtotal - totalDiscount);
  const taxSetting = taxConfigData?.setting;
  const defaultRateObj = (taxConfigData?.rates ?? []).find(
    (r) => r.id === taxSetting?.defaultTaxRateId && r.isActive,
  );
  const taxRatePct = taxSetting?.enableTaxOnSales === false ? 0 : (defaultRateObj?.rate ?? 0);
  const isInclusive = taxSetting?.taxCalculation === 'inclusive';
  const tax =
    taxRatePct <= 0
      ? 0
      : isInclusive
        ? taxableAmount - taxableAmount / (1 + taxRatePct / 100)
        : taxableAmount * (taxRatePct / 100);
  const total = isInclusive ? taxableAmount : taxableAmount + tax;

  const handleApplyCoupon = () => {
    const normalized = couponCode.trim().toUpperCase();
    if (!normalized) return;
    const found = POS_COUPONS[normalized];
    if (!found) {
      toast.error(`Invalid coupon "${normalized}"`);
      return;
    }
    setAppliedCoupon({ code: normalized, ...found });
    setCouponCode('');
    toast.success(`Coupon ${normalized} (${found.label}) applied`);
  };
  const totalItems = cart.reduce((s, c) => s + c.quantity, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: 'calc(100vh - 48px)' }}>
      <PageHeader section="POS" page="Checkout" />

      <div style={{ display: 'flex', gap: '1.25rem', flex: 1, minHeight: 0, marginTop: '-1rem', marginRight: '-2rem', marginBottom: '-1.5rem' }}>
        {/* Left: Search + Categories + Product Grid */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1rem', paddingTop: '1rem', overflowY: 'auto' }}>
          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product by name, SKU or barcode... (F2)"
                className="input-field"
                style={{ paddingLeft: '2.5rem', backgroundColor: '#ffffff', height: '42px' }}
              />
            </div>
            <button
              type="button"
              onClick={() => searchRef.current?.focus()}
              aria-label="Scan barcode"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#6d28d9',
                cursor: 'pointer',
              }}
            >
              <ScanBarcode size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              style={{
                padding: '0.42rem 0.95rem',
                borderRadius: '999px',
                border: 'none',
                background: selectedCategory === 'all' ? 'linear-gradient(90deg, #7c3aed, #6d28d9)' : '#ffffff',
                color: selectedCategory === 'all' ? '#ffffff' : '#374151',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
              }}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                style={{
                  padding: '0.42rem 0.95rem',
                  borderRadius: '999px',
                  border: selectedCategory === cat.name ? '1px solid #7c3aed' : '1px solid #e5e7eb',
                  backgroundColor: selectedCategory === cat.name ? '#f5f3ff' : '#ffffff',
                  color: selectedCategory === cat.name ? '#6d28d9' : '#374151',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.85rem' }}>
            {products.map((p) => {
              const outOfStock = p.stock <= 0;
              const lowStock = p.stock > 0 && p.stock <= p.minStock;
              const badgeBg = outOfStock ? '#fef2f2' : lowStock ? '#fff7ed' : '#f0fdf4';
              const badgeColor = outOfStock ? '#dc2626' : lowStock ? '#c2410c' : '#15803d';
              const badgeBorder = outOfStock ? '#fecaca' : lowStock ? '#fed7aa' : '#bbf7d0';
              const badgeText = outOfStock
                ? 'Out of Stock'
                : lowStock
                  ? `Low (${p.stock})`
                  : `In Stock (${p.stock})`;
              const inCartQty = cart.find((c) => c.product.id === p.id)?.quantity ?? 0;

              return (
                <div
                  key={p.id}
                  onClick={() => {
                    if (!outOfStock) addToCart(p);
                  }}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '14px',
                    border: inCartQty > 0 ? '1.5px solid #8b5cf6' : '1px solid #e2e8f0',
                    padding: '0.85rem',
                    boxShadow: inCartQty > 0
                      ? '0 8px 18px -6px rgba(109, 40, 217, 0.2)'
                      : '0 2px 8px -2px rgba(15, 23, 42, 0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem',
                    opacity: outOfStock ? 0.6 : 1,
                    cursor: outOfStock ? 'not-allowed' : 'pointer',
                    transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: '#64748b',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '6px',
                      }}
                    >
                      {p.sku || 'ITEM'}
                    </span>
                    {inCartQty > 0 && (
                      <span
                        style={{
                          minWidth: '20px',
                          height: '20px',
                          padding: '0 6px',
                          borderRadius: '999px',
                          backgroundColor: '#6d28d9',
                          color: '#ffffff',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {inCartQty}
                      </span>
                    )}
                  </div>
                  <div
                    title={p.name}
                    style={{
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      color: '#0f172a',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {p.name}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
                    {formatCurrency(p.sellingPrice, currency)}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        padding: '0.16rem 0.5rem',
                        borderRadius: '999px',
                        backgroundColor: badgeBg,
                        border: `1px solid ${badgeBorder}`,
                        color: badgeColor,
                      }}
                    >
                      {badgeText}
                    </span>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(p);
                      }}
                      aria-label={`Add ${p.name}`}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: outOfStock ? '#e2e8f0' : '#6d28d9',
                        color: outOfStock ? '#94a3b8' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: outOfStock ? 'not-allowed' : 'pointer',
                        boxShadow: outOfStock ? 'none' : '0 2px 5px rgba(109, 40, 217, 0.25)',
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Resizable Cart & Payment Panel */}
        <div
          style={{
            width: `${cartWidth}px`,
            flexShrink: 0,
            backgroundColor: '#ffffff',
            borderLeft: '1px solid #e5e7eb',
            padding: '0.9rem 1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
            height: '100%',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            onMouseDown={startResizing}
            title="Drag to resize"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: '6px',
              cursor: 'col-resize',
              zIndex: 10,
            }}
          />
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <User size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
              <select
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="input-field"
                style={{ paddingLeft: '2.25rem', fontSize: '0.84rem' }}
              >
                {customers.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setAddCustomerOpen(true)}
              style={{
                padding: '0.58rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #c4b5fd',
                backgroundColor: '#f5f3ff',
                color: '#6d28d9',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              + Add Customer
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#111827' }}>
              Cart ({totalItems} Items)
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              {heldOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHeldModalOpen(true)}
                  style={{ padding: '0.22rem 0.55rem', borderRadius: '6px', border: '1px solid #c4b5fd', backgroundColor: '#f5f3ff', color: '#6d28d9', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Held ({heldOrders.length})
                </button>
              )}
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: 'none', border: 'none', color: '#dc2626', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  <Trash2 size={13} /> Clear Cart
                </button>
              )}
            </div>
          </div>

          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto' }}>
            {cart.length === 0 ? (
              <div style={{ padding: '2rem 0', textAlign: 'center', color: '#9ca3af', fontSize: '0.84rem' }}>
                Click + on any product to add it to the cart.
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.product.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.55rem 0', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.product.name}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>SKU: {item.product.sku}</div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', margin: '0 0.6rem' }}>
                    <button type="button" onClick={() => updateQty(item.product.id, -1)} style={{ width: '24px', height: '24px', borderRadius: '6px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Minus size={12} />
                    </button>
                    <span style={{ minWidth: '20px', textAlign: 'center', fontWeight: 600, fontSize: '0.82rem' }}>{item.quantity}</span>
                    <button type="button" onClick={() => updateQty(item.product.id, 1)} style={{ width: '24px', height: '24px', borderRadius: '6px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Plus size={12} />
                    </button>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#111827', minWidth: '64px', textAlign: 'right' }}>
                    {formatCurrency(item.product.sellingPrice * item.quantity, currency)}
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.4rem 0.65rem', borderRadius: '8px', border: '1px solid #e5e7eb', backgroundColor: '#f8fafc', fontSize: '0.8rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#4b5563', fontWeight: 500 }}>
                <Tag size={14} color="#6d28d9" /> Discount
              </span>
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                style={{ width: '75px', textAlign: 'right', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '0.2rem 0.45rem', fontSize: '0.82rem', backgroundColor: '#fff' }}
              />
            </div>

            {appliedCoupon ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.4rem 0.65rem', borderRadius: '8px', border: '1px solid #bbf7d0', backgroundColor: '#f0fdf4', fontSize: '0.78rem' }}>
                <span style={{ color: '#166534', fontWeight: 600 }}>
                  Coupon: {appliedCoupon.code} ({appliedCoupon.label})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    toast.info('Coupon removed');
                  }}
                  style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 600, fontSize: '0.75rem', cursor: 'pointer' }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCoupon();
                    }
                  }}
                  placeholder="Coupon code (e.g. SAVE10)"
                  className="input-field"
                  style={{ flex: 1, padding: '0.4rem 0.65rem', fontSize: '0.8rem' }}
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={!couponCode.trim()}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #c4b5fd',
                    backgroundColor: '#f5f3ff',
                    color: '#6d28d9',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: couponCode.trim() ? 'pointer' : 'not-allowed',
                    opacity: couponCode.trim() ? 1 : 0.6,
                  }}
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4b5563' }}>
              <span>Subtotal</span>
              <span style={{ fontWeight: 600, color: '#111827' }}>{formatCurrency(subtotal, currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4b5563' }}>
              <span>Discount</span>
              <span style={{ fontWeight: 600, color: '#16a34a' }}>-{formatCurrency(totalDiscount, currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4b5563' }}>
              <span>Tax ({taxRatePct}%{isInclusive ? ' incl.' : ''})</span>
              <span style={{ fontWeight: 600, color: '#111827' }}>{formatCurrency(tax, currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem', paddingTop: '0.6rem', borderTop: '1px solid #e5e7eb' }}>
              <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827' }}>Total</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#6d28d9' }}>{formatCurrency(total, currency)}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem' }}>
            {[
              { id: 'cash' as const, label: 'Cash', icon: Banknote },
              { id: 'card' as const, label: 'Card', icon: CreditCard },
              { id: 'upi' as const, label: 'UPI', icon: Smartphone },
            ].map((pm) => {
              const Icon = pm.icon;
              const active = paymentMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem',
                    padding: '0.45rem',
                    borderRadius: '8px',
                    border: active ? '1.5px solid #7c3aed' : '1px solid #e5e7eb',
                    backgroundColor: active ? '#f5f3ff' : '#ffffff',
                    color: active ? '#6d28d9' : '#374151',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={14} /> {pm.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '0.65rem' }}>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                if (cart.length === 0) return;
                setHeldOrders((prev) => [
                  {
                    id: crypto.randomUUID(),
                    customerName,
                    items: cart,
                    discount,
                    heldAt: new Date().toLocaleTimeString(),
                  },
                  ...prev,
                ]);
                setCart([]);
                setDiscount(0);
      setCouponCode('');
      setAppliedCoupon(null);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.7rem',
                borderRadius: '10px',
                border: '1px solid #e5e7eb',
                backgroundColor: '#ffffff',
                color: '#111827',
                fontWeight: 600,
                fontSize: '0.86rem',
                cursor: cart.length === 0 ? 'not-allowed' : 'pointer',
                opacity: cart.length === 0 ? 0.6 : 1,
              }}
            >
              <Pause size={15} /> Hold Sale
            </button>
            <button
              type="button"
              disabled={cart.length === 0 || checkoutMutation.isPending}
              onClick={() => checkoutMutation.mutate()}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                padding: '0.7rem 1rem',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(90deg, #7c3aed, #6d28d9)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.88rem',
                cursor: cart.length === 0 ? 'not-allowed' : 'pointer',
                opacity: cart.length === 0 ? 0.6 : 1,
                boxShadow: '0 6px 16px -4px rgba(109, 40, 217, 0.35)',
              }}
            >
              {checkoutMutation.isPending ? 'Processing...' : 'Proceed to Payment'} <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
      {/* Add Customer Modal */}
      {addCustomerOpen && (
        <div
          onClick={() => setAddCustomerOpen(false)}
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
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                padding: '1.25rem 1.35rem 1rem',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: '#f5f3ff',
                    border: '1px solid #ddd6fe',
                    color: '#6d28d9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <User size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                    Add Customer
                  </h3>
                  <p style={{ margin: '0.15rem 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                    Add a customer to select for this checkout
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddCustomerOpen(false)}
                aria-label="Close modal"
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  width: '30px',
                  height: '30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmedName = newCustomerName.trim();
                const trimmedPhone = newCustomerPhone.trim();
                const trimmedEmail = newCustomerEmail.trim();
                if (!trimmedName || !trimmedPhone) return;
                createCustomerMutation.mutate({
                  name: trimmedName,
                  phone: trimmedPhone,
                  email: trimmedEmail || undefined,
                });
              }}
            >
              <div style={{ padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <label
                    htmlFor="pos-new-customer-name"
                    style={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}
                  >
                    Customer Full Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                      }}
                    />
                    <input
                      id="pos-new-customer-name"
                      type="text"
                      required
                      autoFocus
                      value={newCustomerName}
                      onChange={(e) => setNewCustomerName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="input-field"
                      style={{ paddingLeft: '2.35rem' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <label
                    htmlFor="pos-new-customer-phone"
                    style={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}
                  >
                    Phone Number <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                      }}
                    />
                    <input
                      id="pos-new-customer-phone"
                      type="tel"
                      required
                      value={newCustomerPhone}
                      onChange={(e) => setNewCustomerPhone(e.target.value)}
                      placeholder="e.g. +1 555 012 3456"
                      className="input-field"
                      style={{ paddingLeft: '2.35rem' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <label
                    htmlFor="pos-new-customer-email"
                    style={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}
                  >
                    Email
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                      }}
                    />
                    <input
                      id="pos-new-customer-email"
                      type="email"
                      value={newCustomerEmail}
                      onChange={(e) => setNewCustomerEmail(e.target.value)}
                      placeholder="e.g. john@example.com"
                      className="input-field"
                      style={{ paddingLeft: '2.35rem' }}
                    />
                  </div>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.65rem',
                  padding: '0.95rem 1.35rem',
                  backgroundColor: '#f8fafc',
                  borderTop: '1px solid #f1f5f9',
                }}
              >
                <button
                  type="button"
                  onClick={() => setAddCustomerOpen(false)}
                  style={{
                    padding: '0.55rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    color: '#475569',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newCustomerName.trim() || !newCustomerPhone.trim()}
                  className="btn-primary"
                  style={{
                    width: 'auto',
                    padding: '0.55rem 1.2rem',
                    fontSize: '0.84rem',
                    opacity: newCustomerName.trim() && newCustomerPhone.trim() ? 1 : 0.6,
                    cursor: newCustomerName.trim() && newCustomerPhone.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  Add Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Held Orders Modal */}
      {heldModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' }}>
          <div style={{ width: '100%', maxWidth: '460px', backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.35rem', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Held Orders ({heldOrders.length})</h3>
              <button type="button" onClick={() => setHeldModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '300px', overflowY: 'auto' }}>
              {heldOrders.map((order) => (
                <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderRadius: '10px', border: '1px solid #e5e7eb', backgroundColor: '#f8fafc' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#111827' }}>{order.customerName}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      {order.items.reduce((s, i) => s + i.quantity, 0)} items • {order.heldAt}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerName(order.customerName);
                        setCart(order.items);
                        setDiscount(order.discount);
                        setHeldOrders((prev) => prev.filter((o) => o.id !== order.id));
                        setHeldModalOpen(false);
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.4rem 0.75rem', borderRadius: '8px', border: 'none', backgroundColor: '#6d28d9', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Play size={12} /> Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeldOrders((prev) => prev.filter((o) => o.id !== order.id))}
                      style={{ padding: '0.4rem 0.6rem', borderRadius: '8px', border: 'none', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.78rem', cursor: 'pointer' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
