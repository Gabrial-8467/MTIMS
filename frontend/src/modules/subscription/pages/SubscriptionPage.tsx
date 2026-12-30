import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Crown,
  Users,
  GitBranch,
  Package,
  HardDrive,
  Calendar,
  CreditCard,
  RefreshCw,
  Check,
  BarChart3,
  FileText,
  Download,
  Building2,
} from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { getBillingOverviewApi, updatePlanApi } from '../../settings/api/billing.api';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';
import { toast } from '../../../stores/toast.store';

const PLANS = [
  {
    name: 'Starter Plan',
    shortName: 'Starter',
    desc: 'Perfect for small shops getting started.',
    monthlyPrice: 99,
    yearlyPrice: 999,
    icon: Package,
    features: [
      'Up to 2 Users',
      'Up to 1 Branch',
      'Up to 1,000 Products',
      '5 GB Storage',
      'Basic Reports',
    ],
  },
  {
    name: 'Pro Plan',
    shortName: 'Pro',
    desc: 'Best for growing businesses.',
    monthlyPrice: 999,
    yearlyPrice: 9999,
    icon: Crown,
    features: [
      'Up to 10 Users',
      'Up to 10 Branches',
      'Unlimited Products',
      '50 GB Storage',
      'Advanced Reports & Analytics',
      'POS (Point of Sale)',
    ],
  },
  {
    name: 'Enterprise Plan',
    shortName: 'Enterprise',
    desc: 'For larger businesses with advanced needs.',
    monthlyPrice: 2499,
    yearlyPrice: 24999,
    icon: Building2,
    features: [
      'Unlimited Users',
      'Unlimited Branches',
      'Unlimited Products',
      '200 GB Storage',
      'Advanced Analytics & Custom Reports',
      'Priority Support',
      'API Access',
    ],
  },
];

export function SubscriptionPage() {
  const queryClient = useQueryClient();
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

  const [tab, setTab] = useState<'plans' | 'usage' | 'history'>('plans');
  const [cycle, setCycle] = useState<'Monthly' | 'Yearly'>('Yearly');

  const { data, isLoading } = useQuery({
    queryKey: ['billing-overview'],
    queryFn: getBillingOverviewApi,
  });

  const planMutation = useMutation({
    mutationFn: updatePlanApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing-overview'] });
      toast.success('Subscription updated');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update subscription');
    },
  });

  if (isLoading || !data) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        <PageHeader section="Subscription" page="Subscription" />
        <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading subscription...</div>
      </div>
    );
  }

  const { subscription: sub, limits, usage, invoices } = data;
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(sub.validTill).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <PageHeader section="Subscription" page="Subscription" />

      <div>
        <h1 style={{ margin: '0 0 0.2rem', fontSize: '1.65rem', fontWeight: 700, color: '#111827' }}>
          Subscription
        </h1>
        <p style={{ margin: 0, fontSize: '0.88rem', color: '#6b7280' }}>
          Manage your plan, usage and billing. Upgrade or change your plan anytime.
        </p>
      </div>

      {/* Top Row: Current Plan + Plan Details */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '1rem' }}>
        <div
          style={{
            borderRadius: '16px',
            padding: '1.4rem',
            background: 'linear-gradient(135deg, #4c1d95 0%, #6d28d9 100%)',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Crown size={22} color="#fde047" />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#ddd6fe', fontWeight: 600 }}>Current Plan</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{sub.planName}</div>
              </div>
            </div>
            <span style={{ padding: '0.22rem 0.7rem', borderRadius: '999px', backgroundColor: sub.status === 'Active' ? '#dcfce7' : '#fee2e2', color: sub.status === 'Active' ? '#15803d' : '#dc2626', fontSize: '0.74rem', fontWeight: 700 }}>
              ● {sub.status}
            </span>
          </div>

          <div style={{ fontSize: '0.82rem', color: '#ede9fe' }}>
            All-in-one inventory management for growing businesses.
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.65rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.15)', textAlign: 'center', fontSize: '0.76rem' }}>
            <div>
              <Users size={16} style={{ marginBottom: '0.25rem', color: '#ddd6fe' }} />
              <div style={{ fontWeight: 700 }}>Up to {limits.users ?? 'Unlimited'} Users</div>
            </div>
            <div>
              <GitBranch size={16} style={{ marginBottom: '0.25rem', color: '#ddd6fe' }} />
              <div style={{ fontWeight: 700 }}>Up to {limits.branches ?? 'Unlimited'} Branches</div>
            </div>
            <div>
              <Package size={16} style={{ marginBottom: '0.25rem', color: '#ddd6fe' }} />
              <div style={{ fontWeight: 700 }}>Unlimited Products</div>
            </div>
            <div>
              <HardDrive size={16} style={{ marginBottom: '0.25rem', color: '#ddd6fe' }} />
              <div style={{ fontWeight: 700 }}>50 GB Storage</div>
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>Plan Details</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}><Calendar size={14} /> Plan Valid Till</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{new Date(sub.validTill).toLocaleDateString()} ({daysLeft} days left)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}><CreditCard size={14} /> Billing Cycle</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{sub.billingCycle}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}><RefreshCw size={14} /> Next Billing Date</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{new Date(sub.nextBillingDate).toLocaleDateString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Next Amount</span>
              <span style={{ fontWeight: 800, color: '#6d28d9' }}>{formatCurrency(sub.amount, currency)}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.55rem' }}>
            <button
              type="button"
              onClick={() => setTab('plans')}
              className="btn-primary"
              style={{ flex: 1, padding: '0.52rem', fontSize: '0.82rem' }}
            >
              Change Plan
            </button>
            <button
              type="button"
              onClick={() =>
                planMutation.mutate({ status: sub.status === 'Active' ? 'Cancelled' : 'Active' })
              }
              style={{ flex: 1, padding: '0.52rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
            >
              {sub.status === 'Active' ? 'Cancel Subscription' : 'Reactivate'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '10px', width: 'fit-content', gap: '0.25rem' }}>
        {[
          { id: 'plans', label: 'Plans', icon: Crown },
          { id: 'usage', label: 'Usage', icon: BarChart3 },
          { id: 'history', label: 'Billing History', icon: FileText },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'plans' | 'usage' | 'history')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: active ? '#6d28d9' : 'transparent',
                color: active ? '#ffffff' : '#64748b',
              }}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'plans' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                Choose the Right Plan for Your Business
              </h2>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Upgrade or downgrade anytime. All plans include core inventory features.
              </p>
            </div>
            <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '10px', gap: '0.25rem' }}>
              {(['Monthly', 'Yearly'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCycle(c)}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: cycle === c ? '#6d28d9' : 'transparent',
                    color: cycle === c ? '#ffffff' : '#64748b',
                  }}
                >
                  {c} {c === 'Yearly' && '• Save 20%'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
            {PLANS.map((plan) => {
              const Icon = plan.icon;
              const isCurrent = sub.planName === plan.name;
              const price = cycle === 'Yearly' ? plan.yearlyPrice : plan.monthlyPrice;
              return (
                <div
                  key={plan.name}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    border: isCurrent ? '2px solid #6d28d9' : '1px solid #e2e8f0',
                    padding: '1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.9rem',
                    boxShadow: isCurrent ? '0 10px 25px -8px rgba(109, 40, 217, 0.2)' : '0 2px 8px rgba(15, 23, 42, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={19} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>{plan.shortName}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{plan.desc}</div>
                      </div>
                    </div>
                    {isCurrent && (
                      <span style={{ padding: '0.18rem 0.55rem', borderRadius: '999px', backgroundColor: '#6d28d9', color: '#fff', fontSize: '0.7rem', fontWeight: 700 }}>
                        Current Plan
                      </span>
                    )}
                  </div>

                  <div>
                    <span style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a' }}>
                      {formatCurrency(price, currency)}
                    </span>
                    <span style={{ fontSize: '0.82rem', color: '#64748b' }}> / {cycle === 'Yearly' ? 'year' : 'month'}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', flex: 1 }}>
                    {plan.features.map((f) => (
                      <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: '#334155' }}>
                        <Check size={14} color="#6d28d9" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || planMutation.isPending}
                    onClick={() =>
                      planMutation.mutate({
                        planName: plan.name,
                        billingCycle: cycle,
                        amount: price,
                      })
                    }
                    className={isCurrent ? undefined : 'btn-primary'}
                    style={
                      isCurrent
                        ? { width: '100%', padding: '0.55rem', borderRadius: '8px', border: 'none', backgroundColor: '#ede9fe', color: '#6d28d9', fontWeight: 700, fontSize: '0.82rem', cursor: 'default' }
                        : { width: '100%', padding: '0.55rem', fontSize: '0.82rem' }
                    }
                  >
                    {isCurrent ? 'Your Current Plan' : plan.yearlyPrice > sub.amount ? 'Upgrade' : 'Downgrade'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'usage' && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>Usage Overview</div>
          {[
            { label: 'Products', used: usage.products, limit: limits.products ?? 'Unlimited', pct: limits.products ? Math.min(100, (usage.products / limits.products) * 100) : Math.min(100, usage.products * 2) },
            { label: 'Users', used: usage.users, limit: limits.users ?? 'Unlimited', pct: limits.users ? Math.min(100, (usage.users / limits.users) * 100) : 0 },
            { label: 'Branches', used: usage.branches, limit: limits.branches ?? 'Unlimited', pct: limits.branches ? Math.min(100, (usage.branches / limits.branches) * 100) : 0 },
          ].map((u) => (
            <div key={u.label} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', fontSize: '0.84rem' }}>
              <span style={{ width: '85px', color: '#475569', fontWeight: 600 }}>{u.label}</span>
              <div style={{ flex: 1, height: '8px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${u.pct}%`, height: '100%', backgroundColor: '#7c3aed', borderRadius: '999px' }} />
              </div>
              <span style={{ width: '95px', textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                {u.used} / {u.limit}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'history' && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem' }}>
          {invoices.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.84rem' }}>
              No billing invoices yet.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Invoice #</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Date</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Plan</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Amount</th>
                  <th style={{ padding: '0.6rem 0.75rem' }}>Status</th>
                  <th style={{ padding: '0.6rem 0.75rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600 }}>{inv.invoiceNo}</td>
                    <td style={{ padding: '0.6rem 0.75rem', color: '#64748b' }}>{new Date(inv.issuedAt).toLocaleDateString()}</td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>{inv.planName}</td>
                    <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600 }}>{formatCurrency(inv.amount, currency)}</td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <span style={{ padding: '0.15rem 0.5rem', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#15803d', fontSize: '0.72rem', fontWeight: 600 }}>
                        {inv.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right' }}>
                      <Download size={14} color="#6d28d9" style={{ cursor: 'pointer' }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
