import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  HelpCircle,
  Store,
  Plus,
  Briefcase,
  GitBranch,
  Globe,
  Clock,
  ArrowRight,
  ArrowLeft,
  Check,
  Package,
  Users,
  Sparkles,
} from 'lucide-react';
import onboardingBackground from '../../../assets/onboarding-background.jpg';
import { PATHS } from '../../../app/router/paths';
import { ApiError } from '../../../lib/api-client';
import { completeOnboardingApi } from '../api/onboarding.api';
import { useTenantStore } from '../../../stores/tenant.store';
import { useBranchStore } from '../../../stores/branch.store';

const steps = [
  { number: 1, title: 'Business Details', subtitle: 'Tell us about your business' },
  { number: 2, title: 'Business Setup', subtitle: 'Configure your inventory' },
  { number: 3, title: 'Create Your First Data', subtitle: 'Add initial products, categories' },
  { number: 4, title: "You're All Set", subtitle: 'Start using Inventory Pro' },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const setTenants = useTenantStore((s) => s.setTenants);
  const setActiveTenant = useTenantStore((s) => s.setActiveTenant);
  const setBranches = useBranchStore((s) => s.setBranches);
  const setActiveBranch = useBranchStore((s) => s.setActiveBranch);

  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Business Details
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [businessModel, setBusinessModel] = useState<'single' | 'multi'>('single');
  const [country, setCountry] = useState('');
  const [timeZone, setTimeZone] = useState('');

  // Step 2: Business Setup
  const [branchName, setBranchName] = useState('Main Store');
  const [branchCode, setBranchCode] = useState('MAIN');
  const [currency, setCurrency] = useState('USD');
  const [plan, setPlan] = useState<'trial' | 'starter' | 'growth'>('trial');

  // Step 3: Create Your First Data
  const [categoryName, setCategoryName] = useState('');
  const [productName, setProductName] = useState('');
  const [openingStock, setOpeningStock] = useState('0');

  // Step 4: Invite Staff
  const [inviteEmail, setInviteEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleNext = async (e: FormEvent) => {
    e.preventDefault();
    if (currentStep < 4) {
      setCurrentStep((s) => s + 1);
      return;
    }

    setServerError(null);
    setIsSubmitting(true);
    try {
      const data = await completeOnboardingApi({
        businessName: businessName.trim() || 'My Business',
        businessType: businessType || 'retail',
        businessModel,
        country: country || 'US',
        timeZone: timeZone || 'UTC',
        branchName:
          branchName.trim() ||
          (businessModel === 'single' ? 'Main Store' : 'Headquarters'),
        branchCode: branchCode.trim() || 'MAIN',
        currency,
        plan,
      });

      setTenants([data.tenant]);
      setActiveTenant(data.tenant);
      if (data.branch) {
        setBranches([data.branch]);
        setActiveBranch(data.branch);
      }
      navigate(PATHS.APP.DASHBOARD);
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : 'Failed to save onboarding details. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        height: '100vh',
        width: '100%',
        display: 'flex',
        overflow: 'hidden',
        backgroundImage: `url(${onboardingBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center bottom',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Left Stepper Sidebar */}
      <aside
        style={{
          width: '25%',
          minWidth: '260px',
          padding: '2rem 1.75rem',
          display: 'flex',
          flexDirection: 'column',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '2.5rem' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Box size={18} color="#fff" />
          </div>
          <span style={{ fontWeight: 700, fontSize: '1.15rem' }}>
            Inventory <span style={{ color: '#c4b5fd' }}>Pro</span>
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {steps.map((step) => {
            const isActive = step.number === currentStep;
            const isCompleted = step.number < currentStep;
            return (
              <div
                key={step.number}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.85rem',
                  padding: isActive ? '0.65rem 0.75rem' : '0 0.75rem',
                  borderRadius: '12px',
                  backgroundColor: isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '999px',
                    backgroundColor: isActive || isCompleted ? '#ffffff' : 'rgba(255, 255, 255, 0.12)',
                    color: isActive || isCompleted ? '#4c1d95' : '#e0e7ff',
                    border: isActive || isCompleted ? 'none' : '1px solid rgba(255, 255, 255, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    flexShrink: 0,
                  }}
                >
                  {isCompleted ? <Check size={14} /> : step.number}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#ffffff' }}>
                    {step.title}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'rgba(224, 231, 255, 0.78)', marginTop: '0.15rem' }}>
                    {step.subtitle}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right Form Content */}
      <main
        style={{
          flex: 1,
          padding: '1.75rem 3.5rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflowY: 'auto',
        }}
      >
        <div>
          {/* Top Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6d28d9', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>
                STEP {currentStep} OF 4
              </div>
              <div style={{ width: '320px', height: '6px', backgroundColor: '#e5e7eb', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${currentStep * 25}%`, height: '100%', backgroundColor: '#6d28d9', borderRadius: '999px', transition: 'width 0.2s ease' }} />
              </div>
            </div>

            <button
              type="button"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: 'none',
                border: 'none',
                color: '#374151',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <HelpCircle size={16} />
              Need help?
            </button>
          </div>

          {/* Dynamic Heading */}
          {currentStep === 1 && (
            <>
              <h1 style={{ margin: '0 0 0.3rem', fontSize: '2.1rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em' }}>
                Tell Us About <span style={{ color: '#6d28d9' }}>Your Business</span>
              </h1>
              <p style={{ margin: '0 0 1.25rem', color: '#4b5563', fontSize: '0.95rem' }}>
                Let&apos;s set up your Inventory Pro account for your business.
              </p>
            </>
          )}
          {currentStep === 2 && (
            <>
              <h1 style={{ margin: '0 0 0.3rem', fontSize: '2.1rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em' }}>
                Configure <span style={{ color: '#6d28d9' }}>Your Setup</span>
              </h1>
              <p style={{ margin: '0 0 1.25rem', color: '#4b5563', fontSize: '0.95rem' }}>
                Create your first branch and choose your starting plan.
              </p>
            </>
          )}
          {currentStep === 3 && (
            <>
              <h1 style={{ margin: '0 0 0.3rem', fontSize: '2.1rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em' }}>
                Create Your <span style={{ color: '#6d28d9' }}>First Data</span>
              </h1>
              <p style={{ margin: '0 0 1.25rem', color: '#4b5563', fontSize: '0.95rem' }}>
                Add an initial category, product, and opening stock (optional).
              </p>
            </>
          )}
          {currentStep === 4 && (
            <>
              <h1 style={{ margin: '0 0 0.3rem', fontSize: '2.1rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em' }}>
                You&apos;re <span style={{ color: '#6d28d9' }}>All Set!</span>
              </h1>
              <p style={{ margin: '0 0 1.25rem', color: '#4b5563', fontSize: '0.95rem' }}>
                Invite a team member or jump straight into your dashboard.
              </p>
            </>
          )}

          {/* Form Card */}
          <form
            id="onboarding-form"
            onSubmit={handleNext}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              padding: '1.5rem 1.75rem',
              boxShadow: '0 18px 40px -12px rgba(15, 23, 42, 0.1)',
              border: '1px solid #f1f5f9',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.15rem',
            }}
          >
            {currentStep === 1 && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '14px',
                      border: '1.5px dashed #c4b5fd',
                      backgroundColor: '#f5f3ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      color: '#6d28d9',
                    }}
                  >
                    <Store size={28} />
                    <span
                      style={{
                        position: 'absolute',
                        right: '-6px',
                        bottom: '-6px',
                        width: '24px',
                        height: '24px',
                        borderRadius: '999px',
                        backgroundColor: '#6d28d9',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Plus size={14} />
                    </span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#111827' }}>
                      Business Logo <span style={{ color: '#6b7280', fontWeight: 400 }}>(Optional)</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.2rem' }}>
                      Add your business logo (JPG, PNG up to 2MB)
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      Business Name <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Store size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                      <input
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="e.g. Sunrise Mart"
                        className="input-field"
                        style={{ paddingLeft: '2.35rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      Business Type <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Briefcase size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                      <select
                        required
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        className="input-field"
                        style={{ paddingLeft: '2.35rem' }}
                      >
                        <option value="">Select business type</option>
                        <option value="retail">Retail Store</option>
                        <option value="wholesale">Wholesale / Distribution</option>
                        <option value="pharmacy">Pharmacy</option>
                        <option value="grocery">Grocery / Supermarket</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Business Model <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <button
                      type="button"
                      onClick={() => setBusinessModel('single')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        border: businessModel === 'single' ? '1.5px solid #7c3aed' : '1px solid #e5e7eb',
                        backgroundColor: businessModel === 'single' ? '#f5f3ff' : '#ffffff',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <Store size={20} color="#6d28d9" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#111827' }}>Single Store</div>
                        <div style={{ fontSize: '0.76rem', color: '#6b7280' }}>Manage one store location</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBusinessModel('multi')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        border: businessModel === 'multi' ? '1.5px solid #7c3aed' : '1px solid #e5e7eb',
                        backgroundColor: businessModel === 'multi' ? '#f5f3ff' : '#ffffff',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <GitBranch size={20} color="#4b5563" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#111827' }}>Multi-Branch</div>
                        <div style={{ fontSize: '0.76rem', color: '#6b7280' }}>Manage multiple store locations</div>
                      </div>
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      Country <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Globe size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                      <select
                        required
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="input-field"
                        style={{ paddingLeft: '2.35rem' }}
                      >
                        <option value="">Select country</option>
                        <option value="US">United States</option>
                        <option value="IN">India</option>
                        <option value="GB">United Kingdom</option>
                        <option value="CA">Canada</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      Time Zone <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Clock size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                      <select
                        required
                        value={timeZone}
                        onChange={(e) => setTimeZone(e.target.value)}
                        className="input-field"
                        style={{ paddingLeft: '2.35rem' }}
                      >
                        <option value="">Select time zone</option>
                        <option value="UTC">UTC</option>
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="America/New_York">America/New_York (EST)</option>
                        <option value="Europe/London">Europe/London (GMT)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            {currentStep === 2 && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      First Branch Name <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      Branch Code <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Default Currency
                  </label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input-field">
                    <option value="USD">USD ($)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    Select Plan
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                    {[
                      { id: 'trial' as const, name: '14-Day Free Trial', desc: 'All features included' },
                      { id: 'starter' as const, name: 'Starter', desc: 'Single branch' },
                      { id: 'growth' as const, name: 'Growth', desc: 'Multi-branch' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlan(p.id)}
                        style={{
                          padding: '0.85rem',
                          borderRadius: '10px',
                          border: plan === p.id ? '1.5px solid #7c3aed' : '1px solid #e5e7eb',
                          backgroundColor: plan === p.id ? '#f5f3ff' : '#ffffff',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#111827' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.2rem' }}>{p.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {currentStep === 3 && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#6d28d9' }}>
                  <Package size={20} />
                  <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Quick-start your catalog (optional)</span>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    First Category
                  </label>
                  <input
                    type="text"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    placeholder="e.g. Beverages"
                    className="input-field"
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      First Product Name
                    </label>
                    <input
                      type="text"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="e.g. Mineral Water 500ml"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                      Opening Stock
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={openingStock}
                      onChange={(e) => setOpeningStock(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>
              </>
            )}

            {currentStep === 4 && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#6d28d9' }}>
                  <Sparkles size={20} />
                  <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    {businessName || 'Your business'} is ready!
                  </span>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Invite a Staff Member (Optional)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Users size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="manager@shop.com"
                      className="input-field"
                      style={{ paddingLeft: '2.35rem' }}
                    />
                  </div>
                </div>
              </>
            )}
          </form>
        </div>

        {/* Bottom Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1.25rem', marginTop: '1rem' }}>
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((s) => s - 1)}
              style={{
                background: 'none',
                border: 'none',
                color: '#111827',
                fontWeight: 600,
                fontSize: '0.92rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <ArrowLeft size={16} /> Back
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(PATHS.LOGIN)}
              style={{
                background: 'none',
                border: 'none',
                color: '#111827',
                fontWeight: 600,
                fontSize: '0.92rem',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            form="onboarding-form"
            disabled={isSubmitting}
            style={{
              padding: '0.7rem 1.5rem',
              background: 'linear-gradient(90deg, #7c3aed, #5b21b6)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              boxShadow: '0 8px 20px -4px rgba(109, 40, 217, 0.4)',
            }}
          >
            {currentStep === 4
              ? isSubmitting
                ? 'Saving...'
                : 'Go to Dashboard'
              : 'Continue'}{' '}
            <ArrowRight size={16} />
          </button>
        </div>
        {serverError && (
          <p style={{ margin: '0.5rem 0 0', color: 'var(--danger)', fontSize: '0.84rem', textAlign: 'right' }}>
            {serverError}
          </p>
        )}
      </main>
    </div>
  );
}
