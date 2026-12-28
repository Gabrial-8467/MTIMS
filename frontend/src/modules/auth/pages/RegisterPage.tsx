import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { registerSchema, type RegisterFormValues } from '../schemas/auth.schema';
import { registerApi } from '../api/auth.api';
import { ApiError } from '../../../lib/api-client';
import { PATHS } from '../../../app/router/paths';
import { useAuthStore } from '../../../stores/auth.store';

export function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const data = await registerApi(values);
      setAuth(data.user, data.accessToken);
      navigate(PATHS.ONBOARDING);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Unable to create account. Please try again.'
      );
    }
  };

  return (
    <div>
      <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem' }}>Create account</h1>
      <p style={{ margin: '0 0 1.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Start managing your business inventory and branches.
      </p>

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
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 500 }}>
            Full name
          </label>
          <input
            type="text"
            {...register('fullName')}
            placeholder="Alex Rivera"
            style={{
              width: '100%',
              padding: '0.6rem 0.75rem',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
            }}
          />
          {errors.fullName && (
            <p style={{ margin: '0.25rem 0 0', color: 'var(--danger)', fontSize: '0.8rem' }}>
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 500 }}>
            Email
          </label>
          <input
            type="email"
            {...register('email')}
            placeholder="owner@shop.com"
            style={{
              width: '100%',
              padding: '0.6rem 0.75rem',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
            }}
          />
          {errors.email && (
            <p style={{ margin: '0.25rem 0 0', color: 'var(--danger)', fontSize: '0.8rem' }}>
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 500 }}>
            Password
          </label>
          <input
            type="password"
            {...register('password')}
            placeholder="At least 8 characters"
            style={{
              width: '100%',
              padding: '0.6rem 0.75rem',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
            }}
          />
          {errors.password && (
            <p style={{ margin: '0.25rem 0 0', color: 'var(--danger)', fontSize: '0.8rem' }}>
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            padding: '0.65rem',
            backgroundColor: 'var(--primary)',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p style={{ marginTop: '1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
        Already have an account?{' '}
        <Link to={PATHS.LOGIN} style={{ color: 'var(--primary)', fontWeight: 500 }}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
