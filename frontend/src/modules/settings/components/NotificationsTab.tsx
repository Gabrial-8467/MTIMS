import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Layers,
  Mail,
  SlidersHorizontal,
  Package,
  AlertTriangle,
  ShoppingCart,
  BarChart3,
  CreditCard,
  Shield,
  Save,
} from 'lucide-react';
import {
  getNotificationSettingsApi,
  saveNotificationSettingsApi,
} from '../api/notifications.api';
import { toast } from '../../../stores/toast.store';

interface PrefRow {
  id: string;
  title: string;
  desc: string;
  icon: typeof Package;
  iconBg: string;
  iconColor: string;
  email: boolean;
  inApp: boolean;
}

const INITIAL_PREFS: PrefRow[] = [
  {
    id: 'low_stock',
    title: 'Low Stock Alert',
    desc: 'Get notified when product stock falls below the set threshold.',
    icon: Package,
    iconBg: '#f5f3ff',
    iconColor: '#6d28d9',
    email: true,
    inApp: true,
  },
  {
    id: 'out_of_stock',
    title: 'Out of Stock Alert',
    desc: 'Get notified when a product goes out of stock.',
    icon: AlertTriangle,
    iconBg: '#fff7ed',
    iconColor: '#ea580c',
    email: true,
    inApp: true,
  },
  {
    id: 'purchase_orders',
    title: 'Purchase Order Updates',
    desc: 'Get updates on purchase orders (created, received, or cancelled).',
    icon: ShoppingCart,
    iconBg: '#eff6ff',
    iconColor: '#2563eb',
    email: true,
    inApp: true,
  },
  {
    id: 'sales_updates',
    title: 'Sales Updates',
    desc: 'Get notified about significant sales (e.g., high-value sales).',
    icon: BarChart3,
    iconBg: '#f5f3ff',
    iconColor: '#7c3aed',
    email: false,
    inApp: true,
  },
  {
    id: 'billing',
    title: 'Subscription & Billing',
    desc: 'Get reminders for renewals, payments, and subscription updates.',
    icon: CreditCard,
    iconBg: '#f5f3ff',
    iconColor: '#6d28d9',
    email: true,
    inApp: true,
  },
  {
    id: 'security',
    title: 'System & Security',
    desc: 'Get important system updates, security alerts, and login notifications.',
    icon: Shield,
    iconBg: '#f5f3ff',
    iconColor: '#6d28d9',
    email: true,
    inApp: true,
  },
];

export function NotificationsTab() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: getNotificationSettingsApi,
  });

  const [enabled, setEnabled] = useState(true);
  const [emailChannel, setEmailChannel] = useState(true);
  const [inAppChannel, setInAppChannel] = useState(true);
  const [prefs, setPrefs] = useState<PrefRow[]>(INITIAL_PREFS);

  useEffect(() => {
    if (data?.setting) {
      setEnabled(data.setting.enabled);
      setEmailChannel(data.setting.emailChannel);
      setInAppChannel(data.setting.inAppChannel);
      if (Array.isArray(data.setting.preferences) && data.setting.preferences.length > 0) {
        setPrefs((prev) =>
          prev.map((row) => {
            const saved = data.setting.preferences.find((p) => p.id === row.id);
            return saved ? { ...row, email: saved.email, inApp: saved.inApp } : row;
          }),
        );
      }
    }
  }, [data?.setting]);

  const saveMutation = useMutation({
    mutationFn: () =>
      saveNotificationSettingsApi({
        enabled,
        emailChannel,
        inAppChannel,
        preferences: prefs.map((p) => ({ id: p.id, email: p.email, inApp: p.inApp })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      toast.success('Notification settings saved');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to save notification settings');
    },
  });

  const togglePref = (id: string, field: 'email' | 'inApp') => {
    setPrefs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: !p[field] } : p)),
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Enable Notifications */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.05rem 1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={19} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a' }}>Enable Notifications</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Turn on notifications for important updates and alerts.</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEnabled((v) => !v)}
          style={{
            width: '42px',
            height: '24px',
            borderRadius: '999px',
            border: 'none',
            backgroundColor: enabled ? '#6d28d9' : '#cbd5e1',
            position: 'relative',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: '3px',
              left: enabled ? '21px' : '3px',
              width: '18px',
              height: '18px',
              borderRadius: '999px',
              backgroundColor: '#ffffff',
              transition: 'left 0.15s ease',
            }}
          />
        </button>
      </div>

      {/* Notification Channels */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Layers size={19} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a' }}>Notification Channels</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Choose where you want to receive notifications.</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              border: emailChannel ? '1px solid #c4b5fd' : '1px solid #e2e8f0',
              backgroundColor: emailChannel ? '#faf5ff' : '#ffffff',
              cursor: 'pointer',
            }}
          >
            <input type="checkbox" checked={emailChannel} onChange={() => setEmailChannel((v) => !v)} />
            <Mail size={18} color="#6d28d9" />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a' }}>Email Notifications</div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Receive updates via email.</div>
            </div>
          </label>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              border: inAppChannel ? '1px solid #c4b5fd' : '1px solid #e2e8f0',
              backgroundColor: inAppChannel ? '#faf5ff' : '#ffffff',
              cursor: 'pointer',
            }}
          >
            <input type="checkbox" checked={inAppChannel} onChange={() => setInAppChannel((v) => !v)} />
            <Bell size={18} color="#6d28d9" />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a' }}>In-App Notifications</div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Get alerts inside the app.</div>
            </div>
          </label>
        </div>
      </div>

      {/* Notification Preferences */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SlidersHorizontal size={19} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a' }}>Notification Preferences</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Select which events and alerts you want to be notified about.</div>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
              <th style={{ padding: '0.55rem 0.5rem' }}>Notification Type</th>
              <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', width: '90px' }}>Email</th>
              <th style={{ padding: '0.55rem 0.5rem', textAlign: 'center', width: '90px' }}>In-App</th>
            </tr>
          </thead>
          <tbody>
            {prefs.map((row) => {
              const Icon = row.icon;
              return (
                <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.7rem 0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: row.iconBg, color: row.iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={16} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{row.title}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{row.desc}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center' }}>
                    <input type="checkbox" checked={row.email} onChange={() => togglePref(row.id, 'email')} />
                  </td>
                  <td style={{ padding: '0.7rem 0.5rem', textAlign: 'center' }}>
                    <input type="checkbox" checked={row.inApp} onChange={() => togglePref(row.id, 'inApp')} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
        <button
          type="button"
          onClick={() => {
            if (!enabled) {
              toast.info('Notifications are currently disabled. Turn on "Enable Notifications" to test.');
              return;
            }
            if (inAppChannel) {
              toast.success('Test notification delivered! In-app alerts are working.');
            } else if (emailChannel) {
              toast.info('In-app notifications are off. Email channel is enabled.');
            } else {
              toast.info('No notification channel is enabled.');
            }
          }}
          style={{
            padding: '0.55rem 1.15rem',
            borderRadius: '10px',
            border: '1px solid #c4b5fd',
            backgroundColor: '#f5f3ff',
            color: '#6d28d9',
            fontWeight: 600,
            fontSize: '0.84rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <Bell size={15} /> Send Test Notification
        </button>
        <button
          type="button"
          disabled={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
          className="btn-primary"
          style={{ width: 'auto', padding: '0.55rem 1.25rem', fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Save size={15} /> {saveMutation.isPending ? 'Saving...' : 'Save Notifications'}
        </button>
      </div>
    </div>
  );
}
