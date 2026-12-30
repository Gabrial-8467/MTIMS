import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Home, ChevronRight, Search, Bell, ChevronDown, Package, Tag, Compass } from 'lucide-react';
import { useAuthStore } from '../../stores/auth.store';
import { useToastStore } from '../../stores/toast.store';
import { getProductsApi } from '../../modules/products/api/products.api';
import { getCategoriesApi } from '../../modules/categories/api/categories.api';
import { PATHS } from '../../app/router/paths';

interface PageHeaderProps {
  section?: string;
  page: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
}

const searchablePages = [
  { label: 'Dashboard', to: PATHS.APP.DASHBOARD },
  { label: 'Products', to: PATHS.APP.PRODUCTS },
  { label: 'Categories', to: PATHS.APP.CATEGORIES },
  { label: 'Inventory', to: PATHS.APP.INVENTORY },
  { label: 'Warehouses', to: PATHS.APP.WAREHOUSES },
  { label: 'Stock Transfers', to: PATHS.APP.STOCK_TRANSFERS },
  { label: 'Stock Adjustments', to: PATHS.APP.STOCK_ADJUSTMENTS },
  { label: 'Sales', to: PATHS.APP.SALES },
  { label: 'Purchases', to: PATHS.APP.PURCHASES },
  { label: 'Customers', to: PATHS.APP.CUSTOMERS },
  { label: 'Suppliers', to: PATHS.APP.SUPPLIERS },
  { label: 'Reports', to: PATHS.APP.REPORTS },
  { label: 'Branches', to: PATHS.APP.BRANCHES },
  { label: 'Team', to: PATHS.APP.EMPLOYEES },
  { label: 'Settings', to: PATHS.APP.SETTINGS },
];

export function PageHeader({
  section,
  page,
  search,
  onSearchChange,
  searchPlaceholder = 'Search anything...',
}: PageHeaderProps) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [internalSearch, setInternalSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const history = useToastStore((s) => s.history);
  const markAllRead = useToastStore((s) => s.markAllRead);
  const clearHistory = useToastStore((s) => s.clearHistory);
  const unreadCount = history.filter((h) => !h.read).length;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const queryValue = search !== undefined ? search : internalSearch;
  const setQueryValue = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setInternalSearch(val);
    setDropdownOpen(val.trim().length > 0);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => inputRef.current?.focus(), 0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const trimmed = queryValue.trim();
  const { data: productsData } = useQuery({
    queryKey: ['global-search-products', trimmed],
    queryFn: () => getProductsApi(trimmed),
    enabled: trimmed.length >= 2,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['global-search-categories'],
    queryFn: getCategoriesApi,
    enabled: trimmed.length >= 2,
  });

  const matchedPages = searchablePages
    .filter((pg) => pg.label.toLowerCase().includes(trimmed.toLowerCase()))
    .slice(0, 4);
  const matchedProducts = (productsData?.products ?? []).slice(0, 4);
  const matchedCategories = (categoriesData?.categories ?? [])
    .filter((c) => c.name.toLowerCase().includes(trimmed.toLowerCase()))
    .slice(0, 3);

  const initials = (user?.fullName ?? 'John Doe')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        backgroundColor: '#ffffff',
        margin: '-1.5rem -2rem 0 -2rem',
        padding: '0.75rem 2rem',
        borderBottom: '1px solid #e5e7eb',
        position: 'relative',
        zIndex: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: '#6b7280' }}>
        <Home size={14} color="#6d28d9" />
        <ChevronRight size={13} />
        {section && (
          <>
            <span>{section}</span>
            <ChevronRight size={13} />
          </>
        )}
        <span
          style={{
            color: '#6d28d9',
            backgroundColor: '#f5f3ff',
            padding: '0.2rem 0.6rem',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '0.8rem',
          }}
        >
          {page}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {!searchOpen ? (
          <button
            type="button"
            aria-label="Open search"
            onClick={() => {
              setSearchOpen(true);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Search size={16} color="#374151" />
          </button>
        ) : (
        <div
          style={{
            position: 'relative',
            width: '280px',
            animation: 'searchBarExpand 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            transformOrigin: 'right center',
          }}
        >
          <style>{`
            @keyframes searchBarExpand {
              from {
                opacity: 0.4;
                transform: scaleX(0.25);
              }
              to {
                opacity: 1;
                transform: scaleX(1);
              }
            }
          `}</style>
          <Search size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
          <input
            ref={inputRef}
            type="text"
            autoFocus
            value={queryValue}
            onFocus={() => {
              if (trimmed.length >= 2) setDropdownOpen(true);
            }}
            onBlur={() =>
              setTimeout(() => {
                setDropdownOpen(false);
                if (!queryValue.trim()) setSearchOpen(false);
              }, 150)
            }
            onChange={(e) => setQueryValue(e.target.value)}
            placeholder={searchPlaceholder}
            className="input-field"
            style={{
              paddingLeft: '2.3rem',
              paddingRight: '4.1rem',
              backgroundColor: '#f8fafc',
              height: '36px',
              fontSize: '0.83rem',
            }}
          />
          <span
            style={{
              position: 'absolute',
              right: '0.55rem',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '0.68rem',
              color: '#6b7280',
              backgroundColor: '#ffffff',
              padding: '0.12rem 0.38rem',
              borderRadius: '5px',
              border: '1px solid #e5e7eb',
            }}
          >
            Ctrl + K
          </span>

          {dropdownOpen && trimmed.length >= 2 && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 14px 30px rgba(15, 23, 42, 0.12)',
                padding: '0.5rem',
                zIndex: 40,
              }}
            >
              {matchedPages.length === 0 && matchedProducts.length === 0 && matchedCategories.length === 0 ? (
                <div style={{ padding: '0.6rem', fontSize: '0.8rem', color: '#6b7280', textAlign: 'center' }}>
                  No results for &ldquo;{trimmed}&rdquo;
                </div>
              ) : (
                <>
                  {matchedPages.length > 0 && (
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#6b7280', padding: '0.25rem 0.5rem' }}>
                        PAGES
                      </div>
                      {matchedPages.map((pg) => (
                        <button
                          key={pg.to}
                          type="button"
                          onMouseDown={() => {
                            setDropdownOpen(false);
                            navigate(pg.to);
                          }}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.45rem 0.5rem',
                            border: 'none',
                            background: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: '0.82rem',
                          }}
                        >
                          <Compass size={14} color="#6d28d9" />
                          <span style={{ fontWeight: 600, color: '#111827' }}>{pg.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchedProducts.length > 0 && (
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#6b7280', padding: '0.25rem 0.5rem' }}>
                        PRODUCTS
                      </div>
                      {matchedProducts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={() => navigate(PATHS.APP.PRODUCTS)}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.45rem 0.5rem',
                            border: 'none',
                            background: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: '0.82rem',
                          }}
                        >
                          <Package size={14} color="#6d28d9" />
                          <span style={{ fontWeight: 600, color: '#111827' }}>{p.name}</span>
                          <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: '#6b7280' }}>{p.sku}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchedCategories.length > 0 && (
                    <div style={{ marginTop: matchedProducts.length > 0 ? '0.35rem' : 0 }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#6b7280', padding: '0.25rem 0.5rem' }}>
                        CATEGORIES
                      </div>
                      {matchedCategories.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onMouseDown={() => navigate(PATHS.APP.CATEGORIES)}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.45rem 0.5rem',
                            border: 'none',
                            background: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: '0.82rem',
                          }}
                        >
                          <Tag size={14} color="#6d28d9" />
                          <span style={{ fontWeight: 600, color: '#111827' }}>{c.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        )}

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((o) => {
                if (!o && unreadCount > 0) markAllRead();
                return !o;
              });
            }}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: notifOpen ? '#f5f3ff' : '#f8fafc',
              border: notifOpen ? '1px solid #c4b5fd' : '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              cursor: 'pointer',
            }}
          >
            <Bell size={16} color={notifOpen ? '#6d28d9' : '#374151'} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '5px',
                  right: '5px',
                  minWidth: '14px',
                  height: '14px',
                  padding: '0 3px',
                  borderRadius: '999px',
                  backgroundColor: '#7c3aed',
                  color: '#ffffff',
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: '320px',
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 14px 30px rgba(15, 23, 42, 0.14)',
                zIndex: 50,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.65rem 0.85rem',
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0f172a' }}>
                  Notifications ({history.length})
                </span>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    style={{ background: 'none', border: 'none', fontSize: '0.72rem', fontWeight: 600, color: '#6d28d9', cursor: 'pointer' }}
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                {history.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.8rem' }}>
                    No notifications yet.
                  </div>
                ) : (
                  history.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.6rem',
                        padding: '0.65rem 0.85rem',
                        borderBottom: '1px solid #f8fafc',
                        fontSize: '0.8rem',
                      }}
                    >
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '999px',
                          marginTop: '5px',
                          flexShrink: 0,
                          backgroundColor:
                            n.variant === 'success' ? '#16a34a' : n.variant === 'error' ? '#dc2626' : '#2563eb',
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ color: '#0f172a', fontWeight: 500, lineHeight: 1.35 }}>{n.message}</div>
                        <div style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                          {new Date(n.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.25rem 0.55rem 0.25rem 0.3rem',
            borderRadius: '999px',
            backgroundColor: '#f8fafc',
            border: '1px solid #e5e7eb',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #7c3aed, #5b21b6)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.75rem',
            }}
          >
            {initials}
          </div>
          <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#111827' }}>
            {user?.fullName ?? 'John Doe'}
          </span>
          <ChevronDown size={14} color="#6b7280" />
        </div>
      </div>
    </header>
  );
}
