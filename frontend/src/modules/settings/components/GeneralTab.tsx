import { useState } from 'react';
import { SlidersHorizontal, FileText, Globe, Clock, Calendar } from 'lucide-react';

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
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
        transition: 'background-color 0.15s ease',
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

export function GeneralTab() {
  const [language, setLanguage] = useState('English');
  const [timezone, setTimezone] = useState('(GMT+05:30) India Standard Time');
  const [dateFormat, setDateFormat] = useState('DD MMM, YYYY (30 Mar, 2026)');
  const [timeFormat, setTimeFormat] = useState('12-hour (02:30 PM)');
  const [autoInvoice, setAutoInvoice] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [allowNegativeStock, setAllowNegativeStock] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
      {/* System Preferences */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', paddingBottom: '0.85rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SlidersHorizontal size={19} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>System Preferences</h2>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.78rem', color: '#64748b' }}>Basic application and display settings.</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>Language</label>
            <div style={{ position: 'relative' }}>
              <Globe size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }}>
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
              </select>
            </div>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>Timezone</label>
            <div style={{ position: 'relative' }}>
              <Clock size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }}>
                <option value="(GMT+05:30) India Standard Time">(GMT+05:30) India Standard Time</option>
                <option value="(GMT+00:00) UTC">(GMT+00:00) UTC</option>
                <option value="(GMT-05:00) Eastern Time">(GMT-05:00) Eastern Time</option>
              </select>
            </div>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>Date Format</label>
            <div style={{ position: 'relative' }}>
              <Calendar size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <select value={dateFormat} onChange={(e) => setDateFormat(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }}>
                <option value="DD MMM, YYYY (30 Mar, 2026)">DD MMM, YYYY (30 Mar, 2026)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>Time Format</label>
            <div style={{ position: 'relative' }}>
              <Clock size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <select value={timeFormat} onChange={(e) => setTimeFormat(e.target.value)} className="input-field" style={{ paddingLeft: '2.3rem' }}>
                <option value="12-hour (02:30 PM)">12-hour (02:30 PM)</option>
                <option value="24-hour (14:30)">24-hour (14:30)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Business Preferences */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', paddingBottom: '0.85rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#6d28d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={19} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>Business Preferences</h2>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.78rem', color: '#64748b' }}>General business operation settings.</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a' }}>Auto-generate Invoice Number</div>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Automatically create unique invoice numbers for sales and purchases.</div>
            </div>
            <ToggleSwitch checked={autoInvoice} onChange={() => setAutoInvoice((v) => !v)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a' }}>Enable Low Stock Alerts</div>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Get notified when product stock falls below the set threshold.</div>
            </div>
            <ToggleSwitch checked={lowStockAlerts} onChange={() => setLowStockAlerts((v) => !v)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#0f172a' }}>Allow Negative Stock</div>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Permit sales even if the stock quantity goes below zero.</div>
            </div>
            <ToggleSwitch checked={allowNegativeStock} onChange={() => setAllowNegativeStock((v) => !v)} />
          </div>
        </div>
      </div>
    </div>
  );
}
