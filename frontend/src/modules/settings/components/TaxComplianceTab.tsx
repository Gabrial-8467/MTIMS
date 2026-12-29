import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Store, Percent, Database, Plus, Trash2, Save, X } from 'lucide-react';
import {
  createTaxRateApi,
  deleteTaxRateApi,
  getTaxConfigApi,
  saveTaxSettingApi,
} from '../api/tax.api';
import { toast } from '../../../stores/toast.store';

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      onClick={onChange}
      style={{
        width: '42px',
        height: '24px',
        borderRadius: '999px',
        border: 'none',
        backgroundColor: checked ? '#6d28d9' : '#cbd5e1',
        position: 'relative',
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: '3px',
          left: checked ? '21px' : '3px',
          width: '18px',
          height: '18px',
          borderRadius: '999px',
          backgroundColor: '#ffffff',
          transition: 'left 0.15s ease',
        }}
      />
    </button>
  );
}

export function TaxComplianceTab() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['tax-config'],
    queryFn: getTaxConfigApi,
  });

  const [regType, setRegType] = useState('GST');
  const [gstin, setGstin] = useState('');
  const [legalName, setLegalName] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [defaultTaxRateId, setDefaultTaxRateId] = useState<string>('');
  const [taxCalc, setTaxCalc] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [taxOnSales, setTaxOnSales] = useState(true);
  const [taxOnPurchases, setTaxOnPurchases] = useState(true);

  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [newRateName, setNewRateName] = useState('');
  const [newRateValue, setNewRateValue] = useState('');

  useEffect(() => {
    if (data?.setting) {
      setRegType(data.setting.registrationType || 'GST');
      setGstin(data.setting.taxId ?? '');
      setLegalName(data.setting.legalName ?? '');
      setRegAddress(data.setting.registeredAddress ?? '');
      setDefaultTaxRateId(data.setting.defaultTaxRateId ?? '');
      setTaxCalc(data.setting.taxCalculation || 'exclusive');
      setTaxOnSales(data.setting.enableTaxOnSales);
      setTaxOnPurchases(data.setting.enableTaxOnPurchases);
    }
  }, [data?.setting]);

  const saveSettingsMutation = useMutation({
    mutationFn: () =>
      saveTaxSettingApi({
        registrationType: regType,
        taxId: gstin.trim() || undefined,
        legalName: legalName.trim() || undefined,
        registeredAddress: regAddress.trim() || undefined,
        defaultTaxRateId: defaultTaxRateId || null,
        taxCalculation: taxCalc,
        enableTaxOnSales: taxOnSales,
        enableTaxOnPurchases: taxOnPurchases,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax-config'] });
      toast.success('Tax & compliance settings saved');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to save tax settings');
    },
  });

  const addRateMutation = useMutation({
    mutationFn: createTaxRateApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax-config'] });
      setRateModalOpen(false);
      setNewRateName('');
      setNewRateValue('');
      toast.success('Tax rate added');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to add tax rate');
    },
  });

  const deleteRateMutation = useMutation({
    mutationFn: deleteTaxRateApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax-config'] });
      toast.info('Tax rate removed');
    },
  });

  const taxRates = data?.rates ?? [];

  const handleAddRateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const rateNum = Number(newRateValue);
    if (!newRateName.trim() || Number.isNaN(rateNum) || rateNum < 0) {
      toast.error('Please enter a valid tax name and rate');
      return;
    }
    addRateMutation.mutate({
      name: newRateName.trim(),
      rate: rateNum,
      type: regType,
    });
  };

  if (isLoading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading tax settings...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Business & Compliance Details */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Store size={19} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>Business &amp; Compliance Details</h3>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.76rem', color: '#64748b' }}>Set your business tax and registration information.</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>Tax Registration Type</label>
            <select value={regType} onChange={(e) => setRegType(e.target.value)} className="input-field">
              {(data?.registrationTypes ?? []).map((t) => (
                <option key={t} value={t}>
                  {t.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>GSTIN / Tax ID</label>
            <input type="text" value={gstin} onChange={(e) => setGstin(e.target.value)} className="input-field" placeholder="Enter Tax ID" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>Business Legal Name</label>
            <input type="text" value={legalName} onChange={(e) => setLegalName(e.target.value)} className="input-field" placeholder="Enter legal name" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>Business Address (as per registration)</label>
            <input type="text" value={regAddress} onChange={(e) => setRegAddress(e.target.value)} className="input-field" placeholder="Enter registered address" />
          </div>
        </div>
      </div>

      {/* Tax Settings */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Percent size={19} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>Tax Settings</h3>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.76rem', color: '#64748b' }}>Configure tax calculation and default tax for transactions.</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>Default Tax</label>
            <select value={defaultTaxRateId} onChange={(e) => setDefaultTaxRateId(e.target.value)} className="input-field">
              <option value="">None (0%)</option>
              {taxRates.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.rate}%)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>Tax Calculation</label>
            <select value={taxCalc} onChange={(e) => setTaxCalc(e.target.value as 'exclusive' | 'inclusive')} className="input-field">
              {(data?.taxCalculations ?? []).map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.25rem' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#0f172a' }}>Enable Tax on Sales</div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Apply tax on sales invoices.</div>
            </div>
            <Toggle checked={taxOnSales} onChange={() => setTaxOnSales((v) => !v)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.25rem' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#0f172a' }}>Enable Tax on Purchases</div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Apply tax on purchase bills.</div>
            </div>
            <Toggle checked={taxOnPurchases} onChange={() => setTaxOnPurchases((v) => !v)} />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
          <button
            type="button"
            disabled={saveSettingsMutation.isPending}
            onClick={() => saveSettingsMutation.mutate()}
            className="btn-primary"
            style={{ width: 'auto', padding: '0.5rem 1.15rem', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Save size={14} /> {saveSettingsMutation.isPending ? 'Saving...' : 'Save Tax Settings'}
          </button>
        </div>
      </div>

      {/* Tax Rates */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Database size={19} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>Tax Rates</h3>
              <p style={{ margin: '0.1rem 0 0', fontSize: '0.76rem', color: '#64748b' }}>Manage and configure tax rates (e.g., GST, VAT).</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRateModalOpen(true)}
            className="btn-primary"
            style={{ width: 'auto', padding: '0.45rem 0.9rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Plus size={14} /> Add Tax Rate
          </button>
        </div>

        {taxRates.length === 0 ? (
          <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.82rem', border: '1px dashed #cbd5e1', borderRadius: '10px' }}>
            No tax rates configured yet. Click &ldquo;+ Add Tax Rate&rdquo; to create one.
          </div>
        ) : (
          <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                  <th style={{ padding: '0.6rem 0.8rem' }}>Tax Name</th>
                  <th style={{ padding: '0.6rem 0.8rem' }}>Rate</th>
                  <th style={{ padding: '0.6rem 0.8rem' }}>Type</th>
                  <th style={{ padding: '0.6rem 0.8rem' }}>Status</th>
                  <th style={{ padding: '0.6rem 0.8rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {taxRates.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.6rem 0.8rem', fontWeight: 600, color: '#0f172a' }}>{r.name}</td>
                    <td style={{ padding: '0.6rem 0.8rem', color: '#475569' }}>{r.rate.toFixed(2)}%</td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <span style={{ padding: '0.15rem 0.5rem', borderRadius: '6px', backgroundColor: '#f5f3ff', color: '#6d28d9', fontSize: '0.74rem', fontWeight: 600 }}>
                        {r.type}
                      </span>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <span style={{ padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: r.isActive ? '#dcfce7' : '#f1f5f9', color: r.isActive ? '#15803d' : '#475569', fontSize: '0.74rem', fontWeight: 600 }}>
                        {r.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '0.6rem 0.8rem', textAlign: 'right' }}>
                      <button type="button" onClick={() => deleteRateMutation.mutate(r.id)} style={{ background: '#fef2f2', border: 'none', borderRadius: '6px', padding: '0.28rem', color: '#dc2626', cursor: 'pointer' }}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rateModalOpen && (
        <div
          onClick={() => setRateModalOpen(false)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Add Tax Rate</h3>
              <button type="button" onClick={() => setRateModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddRateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem' }}>Tax Name *</label>
                <input type="text" required value={newRateName} onChange={(e) => setNewRateName(e.target.value)} className="input-field" placeholder="e.g. GST 18%" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem' }}>Rate (%) *</label>
                <input type="number" required min="0" max="100" step="0.01" value={newRateValue} onChange={(e) => setNewRateValue(e.target.value)} className="input-field" placeholder="18" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" onClick={() => setRateModalOpen(false)} style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={addRateMutation.isPending} className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1.1rem' }}>
                  {addRateMutation.isPending ? 'Adding...' : 'Add Rate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
