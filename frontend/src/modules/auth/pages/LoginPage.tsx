import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Box, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { loginSchema, type LoginFormValues } from '../schemas/auth.schema';
import { loginApi } from '../api/auth.api';
import { ApiError } from '../../../lib/api-client';
import { PATHS } from '../../../app/router/paths';
import { useAuthStore } from '../../../stores/auth.store';
import { useTenantStore } from '../../../stores/tenant.store';
import { useBranchStore } from '../../../stores/branch.store';
import { getOnboardingStatusApi } from '../../onboarding/api/onboarding.api';

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const setTenants = useTenantStore((s) => s.setTenants);
  const setActiveTenant = useTenantStore((s) => s.setActiveTenant);
  const setBranches = useBranchStore((s) => s.setBranches);
  const setActiveBranch = useBranchStore((s) => s.setActiveBranch);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const data = await loginApi(values);
      setAuth(data.user, data.accessToken);
      const status = await getOnboardingStatusApi();
      if (status.tenant) {
        setTenants([status.tenant]);
        setActiveTenant(status.tenant);
        if (status.branch) {
          setBranches([status.branch]);
          setActiveBranch(status.branch);
        }
        navigate(PATHS.APP.DASHBOARD);
      } else {
        navigate(PATHS.ONBOARDING);
      }
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Unable to sign in. Please try again.'
      );
    }
  };

  return (
    <div>
      {/* Card Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '7px',
            background: 'linear-gradient(135deg, #6d28d9, #4f46e5)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Box size={16} />
        </div>
        <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#111827' }}>
          Inventory <span style={{ color: '#6d28d9' }}>Pro</span>
        </span>
      </div>

      {/* Welcome Title */}
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ margin: '0 0 0.3rem', fontSize: '1.65rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em' }}>
          Welcome Back
        </h1>
        <p style={{ margin: 0, color: '#6b7280', fontSize: '0.88rem' }}>
          Sign in to your Inventory Pro account
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {serverError && (
          <div
            role="alert"
            style={{
              padding: '0.6rem 0.75rem',
              borderRadius: '8px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: 'var(--danger)',
              fontSize: '0.82rem',
            }}
          >
            {serverError}
          </div>
        )}
        {/* Email */}
        <div>
          <label
            htmlFor="login-email"
            style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.35rem', fontWeight: 600, color: '#1f2937' }}
          >
            Email Address
          </label>
          <div style={{ position: 'relative' }}>
            <Mail
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9ca3af',
              }}
            />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              placeholder="Enter your email"
              className="input-field"
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>
          {errors.email && (
            <p style={{ margin: '0.3rem 0 0', color: 'var(--danger)', fontSize: '0.78rem' }}>
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="login-password"
            style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.35rem', fontWeight: 600, color: '#1f2937' }}
          >
            Password
          </label>
          <div style={{ position: 'relative' }}>
            <Lock
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9ca3af',
              }}
            />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              {...register('password')}
              placeholder="Enter your password"
              className="input-field"
              style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: '0.7rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: '#6b7280',
                cursor: 'pointer',
                padding: '0.2rem',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p style={{ margin: '0.3rem 0 0', color: 'var(--danger)', fontSize: '0.78rem' }}>
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember me + Forgot password */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', color: '#374151' }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ accentColor: '#6d28d9', width: '15px', height: '15px', cursor: 'pointer' }}
            />
            Remember me
          </label>
          <Link to={PATHS.FORGOT_PASSWORD} style={{ color: '#6d28d9', fontWeight: 600 }}>
            Forgot password?
          </Link>
        </div>

        {/* Sign In Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            width: '100%',
            padding: '0.75rem 1rem',
            background: 'linear-gradient(90deg, #7c3aed, #5b21b6)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 600,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            boxShadow: '0 8px 20px -4px rgba(109, 40, 217, 0.4)',
          }}
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
          {!isSubmitting && <ArrowRight size={16} />}
        </button>
      </form>

      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.25rem 0', color: '#6b7280', fontSize: '0.8rem' }}>
        <div style={{ flex: 1, height: '1px', backgroundColor: '#e5e7eb' }} />
        <span>or continue with</span>
        <div style={{ flex: 1, height: '1px', backgroundColor: '#e5e7eb' }} />
      </div>

      {/* Google Button */}
      <button
        type="button"
        style={{
          width: '100%',
          padding: '0.68rem 1rem',
          backgroundColor: '#ffffff',
          color: '#111827',
          border: '1px solid #e5e7eb',
          borderRadius: '10px',
          fontWeight: 600,
          fontSize: '0.9rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.6rem',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
        </svg>
        Continue with Google
      </button>

      {/* Footer */}
      <p style={{ marginTop: '1.35rem', marginBottom: 0, fontSize: '0.84rem', color: '#4b5563', textAlign: 'center' }}>
        New to Inventory Pro?{' '}
        <Link to={PATHS.REGISTER} style={{ color: '#6d28d9', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
          Start Free Trial <ArrowRight size={14} />
        </Link>
      </p>
    </div>
  );
}
