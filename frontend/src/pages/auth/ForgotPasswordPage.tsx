import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, Copy, Loader2, Sparkles } from 'lucide-react';
import { authService, type ForgotPasswordResponse } from '@/services/authService';
import { apiError } from '@/utils/format';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
});

type FormData = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [error, setError] = useState('');
  const [result, setResult] = useState<ForgotPasswordResponse | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setError('');
    setResult(null);
    try {
      const res = await authService.forgotPassword(data.email.trim());
      setSubmittedEmail(data.email.trim());
      setResult(
        res.data ?? {
          message: res.message || 'If an account exists for that email, a password reset link has been generated.',
        }
      );
    } catch (err) {
      setError(apiError(err, 'Could not process the request. Please try again.'));
    }
  };

  const copyToken = async () => {
    if (!result?.resetToken) return;
    try {
      await navigator.clipboard.writeText(result.resetToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const resetLink = result?.resetToken
    ? `/reset-password?email=${encodeURIComponent(submittedEmail)}&token=${encodeURIComponent(result.resetToken)}`
    : '';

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
            Forgot your password?
          </h1>
          <p style={{ fontSize: 15, color: 'rgba(18,23,24,0.55)' }}>
            Enter your account email and we'll generate a secure reset link.
          </p>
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
              {error}
            </div>
          )}

          {result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
              <div
                style={{
                  background: '#dcfce7',
                  border: '1px solid #86efac',
                  borderRadius: 'var(--radius-lg)',
                  padding: '12px 16px',
                  fontSize: 14,
                  color: '#166534',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                }}
              >
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{result.message}</span>
              </div>

              {result.resetToken && (
                <div
                  style={{
                    background: 'var(--color-linen)',
                    border: '1px dashed rgba(18,23,24,0.3)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                    <Sparkles size={15} /> Development / Demo Mode — Instant Reset
                  </div>
                  <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.65)', lineHeight: 1.5, marginBottom: 12 }}>
                    No email server is configured in development, so the reset link is shown here to let you test
                    password recovery instantly. In production this is never returned by the API.
                  </p>
                  <Link
                    to={resetLink}
                    className="btn-primary"
                    style={{ width: '100%', justifyContent: 'center', marginBottom: 10 }}
                  >
                    Reset Password Now <ArrowRight size={15} />
                  </Link>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <code
                      style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: 12,
                        padding: '8px 10px',
                        background: 'var(--color-paper)',
                        border: '1px solid rgba(18,23,24,0.1)',
                        borderRadius: 'var(--radius-lg)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {result.resetToken}
                    </code>
                    <button type="button" className="btn-ghost" onClick={copyToken} style={{ padding: '7px 12px', fontSize: 13 }}>
                      <Copy size={13} /> {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  {result.expiresAt && (
                    <p style={{ fontSize: 12, color: 'rgba(18,23,24,0.5)', marginTop: 8 }}>
                      Expires {new Date(result.expiresAt).toLocaleTimeString()} (30 minutes, single use)
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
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
                }}
              />
              {errors.email && <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{errors.email.message}</p>}
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Generating…
                </>
              ) : (
                'Send reset link'
              )}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'rgba(18,23,24,0.55)' }}>
          Remembered your password?{' '}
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
