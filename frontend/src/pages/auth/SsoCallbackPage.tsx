import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import { integrationApi } from '@/services/integrationApi';
import { useAuthStore } from '@/store/authStore';
import { apiError } from '@/utils/format';

/**
 * One-click sign-in coming from a connected product (e.g. MytechERP). The ERP hands the browser a
 * 60-second, single-use ticket; it is exchanged here for this company's own HRM session.
 * No token ever travels in the URL.
 */
export default function SsoCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const ran = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const ticket = params.get('ticket');
    if (!ticket) {
      setError('This sign-in link is incomplete. Please start again from your ERP.');
      return;
    }
    (async () => {
      try {
        const res = await integrationApi.redeemSso(ticket);
        const s = res.data;
        if (!s) throw new Error('Empty sign-in response');
        useAuthStore.getState().logout(); // never mix two people's sessions
        useAuthStore.getState().setUser({
          userId: s.userId,
          fullName: s.fullName,
          email: s.email,
          accessToken: s.accessToken,
          refreshToken: s.refreshToken,
        });
        useAuthStore.getState().setProfile({ roles: s.roles, permissions: s.permissions });
        // Full navigation so every cached query from a previous session is discarded.
        window.location.replace('/dashboard');
      } catch (e) {
        setError(apiError(e, 'This sign-in link has expired. Please start again from your ERP.'));
      }
    })();
  }, [params, navigate]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-parchment)', padding: 24 }}>
      <div className="card" style={{ maxWidth: 420, width: '100%', padding: 32, textAlign: 'center' }}>
        {error ? (
          <>
            <AlertTriangle size={36} color="#b42318" style={{ margin: '0 auto 12px' }} />
            <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Couldn’t sign you in</h1>
            <p style={{ color: 'var(--color-slate)', fontSize: 14, margin: '0 0 20px' }}>{error}</p>
            <button type="button" className="btn-primary" onClick={() => navigate('/login')}>
              Go to sign in
            </button>
          </>
        ) : (
          <>
            <ShieldCheck size={36} color="#067647" style={{ margin: '0 auto 12px' }} />
            <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Opening your HR &amp; Payroll workspace</h1>
            <p style={{ color: 'var(--color-slate)', fontSize: 14, margin: '0 0 16px' }}>
              Verifying your secure one-time link…
            </p>
            <Loader2 size={22} className="animate-spin" style={{ margin: '0 auto' }} />
          </>
        )}
      </div>
    </div>
  );
}
