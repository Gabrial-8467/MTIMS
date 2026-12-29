import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Crown,
  CheckCircle2,
  Calendar,
  CreditCard,
  BarChart3,
  FileText,
  Download,
  Plus,
} from 'lucide-react';
import { getBillingOverviewApi, updatePlanApi } from '../api/billing.api';
import { useTenantStore } from '../../../stores/tenant.store';
import { formatCurrency } from '../../../lib/currency';
import { toast } from '../../../stores/toast.store';

export function BillingTab() {
  const queryClient = useQueryClient();
  const activeTenant = useTenantStore((s) => s.activeTenant);
  const currency = activeTenant?.currency ?? 'USD';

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
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading billing details...</div>;
  }

  const { subscription: sub, features, limits, usage, invoices } = data;
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(sub.validTill).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Top Row: Current Plan + Billing Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '1rem' }}>
        <div
          style={{
            borderRadius: '16px',
            padding: '1.35rem',
            background: 'linear-gradient(135deg, #4c1d95 0%, #6d28d9 100%)',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Crown size={20} color="#fde047" />
              </div>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#ddd6fe', fontWeight: 600 }}>Current Plan</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{sub.planName}</div>
              </div>
            </div>
            <span style={{ padding: '0.2rem 0.65rem', borderRadius: '999px', backgroundColor: sub.status === 'Active' ? '#dcfce7' : '#fee2e2', color: sub.status === 'Active' ? '#15803d' : '#dc2626', fontSize: '0.74rem', fontWeight: 700 }}>
              ● {sub.status}
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#ede9fe' }}>
            All-in-one inventory management for growing businesses.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem', fontSize: '0.78rem' }}>
            {features.map((f) => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={14} color="#a78bfa" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.15rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}><Calendar size={14} /> Plan Valid Till</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{new Date(sub.validTill).toLocaleDateString()} ({daysLeft}d left)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Billing Cycle</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{sub.billingCycle}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Next Billing Date</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{new Date(sub.nextBillingDate).toLocaleDateString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Next Amount</span>
              <span style={{ fontWeight: 800, color: '#6d28d9' }}>{formatCurrency(sub.amount, currency)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() =>
                planMutation.mutate({
                  billingCycle: sub.billingCycle === 'Yearly' ? 'Monthly' : 'Yearly',
                })
              }
              className="btn-primary"
              style={{ flex: 1, padding: '0.5rem', fontSize: '0.8rem' }}
            >
              Switch to {sub.billingCycle === 'Yearly' ? 'Monthly' : 'Yearly'}
            </button>
            <button
              type="button"
              onClick={() =>
                planMutation.mutate({ status: sub.status === 'Active' ? 'Cancelled' : 'Active' })
              }
              style={{ flex: 1, padding: '0.5rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
            >
              {sub.status === 'Active' ? 'Cancel Subscription' : 'Reactivate'}
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Usage Overview + Payment Method */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '1rem' }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
              <BarChart3 size={17} color="#6d28d9" /> Usage Overview
            </div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6d28d9' }}>{sub.planName} Limits</span>
          </div>
          {[
            {
              label: 'Products',
              used: usage.products,
              limit: limits.products ?? 'Unlimited',
              pct: limits.products ? Math.min(100, (usage.products / limits.products) * 100) : Math.min(100, usage.products * 2),
            },
            {
              label: 'Users',
              used: usage.users,
              limit: limits.users ?? 'Unlimited',
              pct: limits.users ? Math.min(100, (usage.users / limits.users) * 100) : 0,
            },
            {
              label: 'Branches',
              used: usage.branches,
              limit: limits.branches ?? 'Unlimited',
              pct: limits.branches ? Math.min(100, (usage.branches / limits.branches) * 100) : 0,
            },
          ].map((u) => (
            <div key={u.label} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem' }}>
              <span style={{ width: '75px', color: '#475569', fontWeight: 600 }}>{u.label}</span>
              <div style={{ flex: 1, height: '8px', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${u.pct}%`, height: '100%', backgroundColor: '#7c3aed', borderRadius: '999px' }} />
              </div>
              <span style={{ width: '80px', textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                {u.used} / {u.limit}
              </span>
            </div>
          ))}
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
            <CreditCard size={17} color="#6d28d9" /> Payment Method
          </div>
          {sub.cardLast4 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
              <span style={{ padding: '0.25rem 0.5rem', borderRadius: '6px', backgroundColor: '#eff6ff', color: '#1d4ed8', fontWeight: 800, fontSize: '0.75rem' }}>
                {sub.cardBrand}
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#0f172a' }}>
                  {sub.cardBrand} ending in {sub.cardLast4}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Expires {sub.cardExpiry}</div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '0.75rem', borderRadius: '10px', border: '1px dashed #cbd5e1', color: '#94a3b8', fontSize: '0.82rem', textAlign: 'center' }}>
              No payment method added
            </div>
          )}
          <button
            type="button"
            onClick={() => toast.info('Payment method update coming soon')}
            style={{ background: 'none', border: 'none', padding: 0, color: '#6d28d9', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}
          >
            <Plus size={14} /> Add Payment Method
          </button>
        </div>
      </div>

      {/* Billing History */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
          <FileText size={17} color="#6d28d9" /> Billing History
        </div>
        {invoices.length === 0 ? (
          <div style={{ padding: '1.25rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.82rem' }}>
            No billing invoices yet.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                <th style={{ padding: '0.55rem 0.75rem' }}>Invoice #</th>
                <th style={{ padding: '0.55rem 0.75rem' }}>Date</th>
                <th style={{ padding: '0.55rem 0.75rem' }}>Plan</th>
                <th style={{ padding: '0.55rem 0.75rem' }}>Amount</th>
                <th style={{ padding: '0.55rem 0.75rem' }}>Status</th>
                <th style={{ padding: '0.55rem 0.75rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.55rem 0.75rem', fontWeight: 600 }}>{inv.invoiceNo}</td>
                  <td style={{ padding: '0.55rem 0.75rem', color: '#64748b' }}>{new Date(inv.issuedAt).toLocaleDateString()}</td>
                  <td style={{ padding: '0.55rem 0.75rem' }}>{inv.planName}</td>
                  <td style={{ padding: '0.55rem 0.75rem', fontWeight: 600 }}>{formatCurrency(inv.amount, currency)}</td>
                  <td style={{ padding: '0.55rem 0.75rem' }}>
                    <span style={{ padding: '0.15rem 0.5rem', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#15803d', fontSize: '0.72rem', fontWeight: 600 }}>
                      {inv.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.55rem 0.75rem', textAlign: 'right' }}>
                    <Download size={14} color="#6d28d9" style={{ cursor: 'pointer' }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
