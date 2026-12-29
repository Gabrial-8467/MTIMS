import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Store,
  Users,
  Package,
  ShoppingCart,
  Truck,
  FileText,
  Bell,
  CreditCard,
  Upload,
  Trash2,
  Save,
  Mail,
  Phone,
  MapPin,
  DollarSign,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { apiRequest } from '../../../lib/api-client';
import { useTenantStore } from '../../../stores/tenant.store';
import { toast } from '../../../stores/toast.store';
import { UsersRolesTab } from '../components/UsersRolesTab';
import { TaxComplianceTab } from '../components/TaxComplianceTab';
import { BillingTab } from '../components/BillingTab';

const SETTINGS_TABS = [
  { id: 'business', label: 'Business Profile', icon: Store },
  { id: 'users', label: 'Roles', icon: Users },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'sales', label: 'Sales', icon: ShoppingCart },
  { id: 'purchases', label: 'Purchases', icon: Truck },
  { id: 'tax', label: 'Tax & Compliance', icon: FileText },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'billing', label: 'Billing & Subscription', icon: CreditCard },
] as const;

type SettingsTabId = (typeof SETTINGS_TABS)[number]['id'];

export function SettingsPage() {
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const setActiveTenant = useTenantStore((s) => s.setActiveTenant);

  const [activeTab, setActiveTab] = useState<SettingsTabId>('business');
  const [businessName, setBusinessName] = useState(activeTenant?.name ?? 'Sunrise Mart');
  const [businessType, setBusinessType] = useState('Retail');
  const [email, setEmail] = useState('admin@sunrisemart.com');
  const [phone, setPhone] = useState('+1 555-0101');
  const [address, setAddress] = useState('123 Market Street, Downtown');
  const [currency, setCurrency] = useState(activeTenant?.currency ?? 'USD');
  const [multiBranch, setMultiBranch] = useState(true);
  const logoStorageKey = `mtims_business_logo_${activeTenant?.id ?? 'default'}`;
  const [logoUrl, setLogoUrl] = useState<string | null>(() => localStorage.getItem(logoStorageKey));
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [lowStockAlert, setLowStockAlert] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/onboarding/tenant', {
        method: 'PATCH',
        body: { name: businessName.trim(), currency },
      });
      if (activeTenant) {
        setActiveTenant({
          ...activeTenant,
          name: businessName.trim() || activeTenant.name,
          currency,
        });
      }
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  const handleDiscard = () => {
    setBusinessName(activeTenant?.name ?? 'Sunrise Mart');
    setCurrency(activeTenant?.currency ?? 'USD');
    toast.info('Changes discarded');
  };

  const handleLogoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setLogoUrl(dataUrl);
      localStorage.setItem(logoStorageKey, dataUrl);
      window.dispatchEvent(new Event('mtims-logo-updated'));
      toast.success('Logo uploaded');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveLogo = () => {
    setLogoUrl(null);
    localStorage.removeItem(logoStorageKey);
    window.dispatchEvent(new Event('mtims-logo-updated'));
    toast.info('Logo removed');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <PageHeader section="Settings" page="Settings" />

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left Tab Menu */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #eef2ff',
            padding: '0.6rem',
            boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.2rem',
          }}
        >
          {SETTINGS_TABS.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isActive ? '#f5f3ff' : 'transparent',
                  color: isActive ? '#6d28d9' : '#475569',
                  fontSize: '0.84rem',
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={16} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Content Card */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #eef2ff',
            padding: '1.5rem',
            boxShadow: '0 4px 14px -4px rgba(15, 23, 42, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {activeTab === 'business' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Store size={20} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                    Business Profile
                  </h2>
                  <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Update your business information and preferences.
                  </p>
                </div>
              </div>

              {/* Business Logo */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fafafa' }}>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  style={{ display: 'none' }}
                />
                <div style={{ width: '68px', height: '68px', borderRadius: '14px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                  {logoUrl ? (
                    <img src={logoUrl} alt="Business Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Store size={30} />
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>Business Logo</div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Recommended size: 512 × 512 px</div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.15rem' }}>
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.38rem 0.8rem', borderRadius: '8px', border: '1px solid #c4b5fd', backgroundColor: '#ffffff', color: '#6d28d9', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Upload size={14} /> Upload Logo
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      disabled={!logoUrl}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.38rem 0.8rem', borderRadius: '8px', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.78rem', fontWeight: 600, cursor: logoUrl ? 'pointer' : 'not-allowed', opacity: logoUrl ? 1 : 0.5 }}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              </div>

              {/* 2-Column Form */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.95rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Business Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Store size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }} />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Business Type <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} className="input-field">
                    <option value="Retail">Retail</option>
                    <option value="Wholesale">Wholesale</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Manufacturing">Manufacturing</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Email
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }} />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Phone
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }} />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }} />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    Currency <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <DollarSign size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }}>
                      <option value="USD">USD - US Dollar</option>
                      <option value="INR">INR - Indian Rupee</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Enable multi-branch */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingTop: '0.25rem' }}>
                <button
                  type="button"
                  onClick={() => setMultiBranch((v) => !v)}
                  style={{
                    width: '42px',
                    height: '24px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: multiBranch ? '#6d28d9' : '#cbd5e1',
                    position: 'relative',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: '3px',
                      left: multiBranch ? '21px' : '3px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '999px',
                      backgroundColor: '#ffffff',
                      transition: 'left 0.15s ease',
                    }}
                  />
                </button>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a' }}>Enable multi-branch</div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Manage multiple branches under this business.</div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'users' && <UsersRolesTab />}
          {activeTab === 'tax' && <TaxComplianceTab />}
          {activeTab === 'billing' && <BillingTab />}
          {activeTab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                Notifications
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={lowStockAlert} onChange={(e) => setLowStockAlert(e.target.checked)} />
                  Low stock alerts
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={emailNotif} onChange={(e) => setEmailNotif(e.target.checked)} />
                  Email order summaries
                </label>
              </div>
            </div>
          )}
          {activeTab !== 'business' && activeTab !== 'users' && activeTab !== 'tax' && activeTab !== 'notifications' && activeTab !== 'billing' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                {SETTINGS_TABS.find((t) => t.id === activeTab)?.label}
              </h2>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>
                Configuration options for {SETTINGS_TABS.find((t) => t.id === activeTab)?.label}.
              </p>
            </div>
          )}

          {/* Footer */}
          {activeTab !== 'users' && activeTab !== 'billing' && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
              <button
                type="button"
                onClick={handleDiscard}
                style={{ padding: '0.58rem 1.15rem', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', color: '#334155', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
              >
                Discard Changes
              </button>
              <button
                type="button"
                onClick={(e) => handleSave(e as unknown as FormEvent)}
                className="btn-primary"
                style={{ width: 'auto', padding: '0.58rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem' }}
              >
                <Save size={15} /> Save Changes
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
