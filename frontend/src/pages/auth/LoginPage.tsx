import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, Sparkles } from 'lucide-react';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormData = z.infer<typeof schema>;

const DEMO_ROLES = [
  {
    role: 'Employee',
    desc: 'Self-Service Portal',
    email: 'fatima.employee@fieldzenpro.com',
  },
  {
    role: 'Dept Manager',
    desc: 'Team Approvals',
    email: 'danish.manager@fieldzenpro.com',
  },
  {
    role: 'HR Manager',
    desc: 'People & Attendance',
    email: 'zainab.hr@fieldzenpro.com',
  },
  {
    role: 'Payroll Officer',
    desc: 'Payroll & Finance',
    email: 'usman.payroll@fieldzenpro.com',
  },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const justReset = searchParams.get('reset') === '1';
  const { setUser, setProfile } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setApiError('');
    try {
      const res = await authService.login(data);
      if (res.success) {
        queryClient.clear();
        setProfile({ employeeId: null, roles: [], permissions: [] });
        setUser({
          userId: res.data.userId,
          fullName: res.data.fullName,
          email: res.data.email,
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
        });
        navigate('/dashboard');
      }
    } catch (err: any) {
      setApiError(err?.response?.data?.message || 'Login failed. Please try again.');
    }
  };

  const fillDemoRole = (email: string) => {
    setApiError('');
    setValue('email', email, { shouldValidate: true, shouldDirty: true });
    setValue('password', 'Demo@1234', { shouldValidate: true, shouldDirty: true });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-parchment)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div
            style={{
              width: 48,
              height: 48,
              background: 'var(--color-honey)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 22,
              color: 'var(--color-ink)',
              margin: '0 auto 16px',
            }}
          >
            <Link to="/" title="Back to home" style={{ color: 'inherit', textDecoration: 'none' }}>E</Link>
          </div>
          <h1
            style={{
              fontSize: 29,
              fontWeight: 500,
              letterSpacing: '-0.29px',
              color: 'var(--color-ink)',
              marginBottom: 6,
            }}
          >
            Enterprise HRM
          </h1>
          <p style={{ fontSize: 15, color: 'rgba(18,23,24,0.55)', fontWeight: 400 }}>
            Sign in to your account
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: '36px 32px' }}>
          {justReset && !apiError && (
            <div
              style={{
                background: '#dcfce7',
                border: '1px solid #86efac',
                borderRadius: 'var(--radius-lg)',
                padding: '12px 16px',
                marginBottom: 20,
                fontSize: 14,
                color: '#166534',
              }}
            >
              Your password has been reset. Please sign in with your new password.
            </div>
          )}
          {apiError && (
            <div
              style={{
                background: '#fee2e2',
                border: '1px solid #fca5a5',
                borderRadius: 'var(--radius-lg)',
                padding: '12px 16px',
                marginBottom: 20,
                fontSize: 14,
                color: '#991b1b',
              }}
            >
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Email */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--color-ink)',
                  marginBottom: 6,
                }}
              >
                Email address
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="you@company.com"
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-lg)',
                  border: errors.email ? '1px solid #f87171' : '1px solid rgba(18,23,24,0.15)',
                  background: 'var(--color-paper)',
                  fontSize: 15,
                  color: 'var(--color-ink)',
                  outline: 'none',
                  transition: 'border-color 0.15s',
                }}
                onFocus={(e) => {
                  if (!errors.email) e.target.style.borderColor = 'rgba(18,23,24,0.4)';
                }}
                onBlur={(e) => {
                  if (!errors.email) e.target.style.borderColor = 'rgba(18,23,24,0.15)';
                }}
              />
              {errors.email && (
                <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: 14,
                    fontWeight: 500,
                    color: 'var(--color-ink)',
                  }}
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)', textDecoration: 'underline' }}
                >
                  Forgot password?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '11px 44px 11px 14px',
                    borderRadius: 'var(--radius-lg)',
                    border: errors.password ? '1px solid #f87171' : '1px solid rgba(18,23,24,0.15)',
                    background: 'var(--color-paper)',
                    fontSize: 15,
                    color: 'var(--color-ink)',
                    outline: 'none',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={(e) => {
                    if (!errors.password) e.target.style.borderColor = 'rgba(18,23,24,0.4)';
                  }}
                  onBlur={(e) => {
                    if (!errors.password) e.target.style.borderColor = 'rgba(18,23,24,0.15)';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'rgba(18,23,24,0.4)',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>
        </div>

        {/* 1-Click Role Workflow Switcher */}
        <div
          style={{
            marginTop: 16,
            padding: '14px 16px',
            borderRadius: 'var(--radius-xl)',
            background: 'var(--color-linen)',
            border: '1px solid rgba(18,23,24,0.08)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              marginBottom: 10,
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--color-ink)',
              }}
            >
              <Sparkles size={13} /> Explore Role Workflows (1-Click Fill)
            </span>
            <span style={{ fontSize: 11, color: 'rgba(18,23,24,0.5)' }}>Pass: Demo@1234</span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 8,
            }}
          >
            {DEMO_ROLES.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => fillDemoRole(d.email)}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--color-paper)',
                  border: '1px solid rgba(18,23,24,0.1)',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s, transform 0.1s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(18,23,24,0.35)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(18,23,24,0.1)';
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-ink)' }}>{d.role}</div>
                <div style={{ fontSize: 11, color: 'rgba(18,23,24,0.55)' }}>{d.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Register link */}
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'rgba(18,23,24,0.55)' }}>
          Don't have an account?{' '}
          <Link
            to="/register"
            style={{ color: 'var(--color-ink)', fontWeight: 500, textDecoration: 'underline' }}
          >
            Create one
          </Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: 8, fontSize: 13 }}>
          <Link to="/" style={{ color: 'rgba(18,23,24,0.55)', textDecoration: 'none' }}>← Back to home</Link>
        </p>
      </div>
    </div>
  );
}
