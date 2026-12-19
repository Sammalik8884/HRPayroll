import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { authService } from '@/services/authService';
import { apiError } from '@/utils/format';

const schema = z
  .object({
    email: z.string().email('Enter a valid email'),
    token: z.string().min(6, 'Reset token is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

const inputStyle = (hasError: boolean): React.CSSProperties => ({
  width: '100%',
  padding: '11px 44px 11px 14px',
  borderRadius: 'var(--radius-lg)',
  border: hasError ? '1px solid #f87171' : '1px solid rgba(18,23,24,0.15)',
  background: 'var(--color-paper)',
  fontSize: 15,
  color: 'var(--color-ink)',
  outline: 'none',
});

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--color-ink)',
  marginBottom: 6,
};

const eyeBtn: React.CSSProperties = {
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
};

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: params.get('email') ?? '',
      token: params.get('token') ?? '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: FormData) => {
    setError('');
    try {
      await authService.resetPassword({
        email: data.email.trim(),
        token: data.token.trim(),
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      navigate('/login?reset=1', { replace: true });
    } catch (err) {
      setError(apiError(err, 'Failed to reset password. Token may be invalid or expired.'));
    }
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
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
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
          <h1 style={{ fontSize: 27, fontWeight: 500, letterSpacing: '-0.29px', color: 'var(--color-ink)', marginBottom: 6 }}>
            Set a new password
          </h1>
          <p style={{ fontSize: 15, color: 'rgba(18,23,24,0.55)' }}>Choose a strong password you haven't used before.</p>
        </div>

        <div className="card" style={{ padding: '32px 28px' }}>
          {error && (
            <div
              style={{
                background: '#fee2e2',
                border: '1px solid #fca5a5',
                borderRadius: 'var(--radius-lg)',
                padding: '12px 16px',
                marginBottom: 18,
                fontSize: 14,
                color: '#991b1b',
              }}
            >
              {error}{' '}
              <Link to="/forgot-password" style={{ color: '#991b1b', textDecoration: 'underline' }}>
                Request a new token
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <label style={labelStyle}>Email address</label>
              <input type="email" {...register('email')} style={{ ...inputStyle(!!errors.email), paddingRight: 14 }} />
              {errors.email && <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{errors.email.message}</p>}
            </div>

            <div>
              <label style={labelStyle}>Reset token</label>
              <input
                type="text"
                {...register('token')}
                placeholder="Paste your reset token"
                style={{ ...inputStyle(!!errors.token), paddingRight: 14, fontFamily: 'monospace', fontSize: 13 }}
              />
              {errors.token && <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{errors.token.message}</p>}
            </div>

            <div>
              <label style={labelStyle}>New password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNew ? 'text' : 'password'}
                  {...register('newPassword')}
                  placeholder="At least 8 characters"
                  style={inputStyle(!!errors.newPassword)}
                />
                <button type="button" onClick={() => setShowNew(!showNew)} style={eyeBtn} aria-label="Toggle password visibility">
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.newPassword && (
                <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{errors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label style={labelStyle}>Confirm new password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  {...register('confirmPassword')}
                  placeholder="Re-enter new password"
                  style={inputStyle(!!errors.confirmPassword)}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  style={eyeBtn}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Resetting…
                </>
              ) : (
                'Reset password'
              )}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'rgba(18,23,24,0.55)' }}>
          <Link to="/login" style={{ color: 'var(--color-ink)', fontWeight: 500, textDecoration: 'underline' }}>
            Back to sign in
          </Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: 8, fontSize: 13 }}>
          <Link to="/" style={{ color: 'rgba(18,23,24,0.55)', textDecoration: 'none' }}>← Back to home</Link>
        </p>
      </div>
    </div>
  );
}
