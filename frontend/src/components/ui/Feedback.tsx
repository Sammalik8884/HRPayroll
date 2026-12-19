import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw, ShieldAlert } from 'lucide-react';
import { usePermission } from '@/hooks/usePermission';

export interface TabItem {
  key: string;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: TabItem[];
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="ui-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={active === t.key}
          onClick={() => onChange(t.key)}
          className={`ui-tab-btn ${active === t.key ? 'active' : ''}`}
        >
          {t.icon}
          <span>{t.label}</span>
          {t.badge !== undefined && (
            <span
              style={{
                background: active === t.key ? 'var(--color-ink)' : 'rgba(18,23,24,0.1)',
                color: active === t.key ? 'var(--color-paper)' : 'var(--color-ink)',
                borderRadius: 999,
                padding: '1px 7px',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {t.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export type BadgeVariant = 'success' | 'warning' | 'error' | 'neutral' | 'info';

export function Badge({ variant = 'neutral', children }: { variant?: BadgeVariant; children: ReactNode }) {
  return <span className={`badge-${variant}`}>{children}</span>;
}

export function Spinner({ size = 18 }: { size?: number }) {
  return <Loader2 size={size} style={{ animation: 'ui-spin 1s linear infinite' }} />;
}

export function Skeleton({ height = 20, width = '100%' }: { height?: number | string; width?: number | string }) {
  return <div className="ui-skeleton" style={{ height, width }} />;
}

export function EmptyState({
  title = 'No data',
  description,
  action,
  icon,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="card" style={{ padding: '48px 20px', textAlign: 'center' }}>
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 'var(--radius-xl)',
          background: 'var(--color-linen)',
          border: '1px solid rgba(18,23,24,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 14px',
        }}
      >
        {icon ?? <Inbox size={22} style={{ color: 'var(--color-ink)' }} />}
      </div>
      <h3 style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>{title}</h3>
      {description && (
        <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', maxWidth: 320, margin: '0 auto 16px' }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

export function ErrorState({
  message = 'Failed to load data.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="card" style={{ padding: '40px 20px', textAlign: 'center' }}>
      <AlertTriangle size={28} style={{ color: '#dc2626', margin: '0 auto 10px' }} />
      <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 14 }}>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-primary" style={{ fontSize: 13, padding: '8px 16px' }}>
          <RefreshCw size={14} /> Retry
        </button>
      )}
    </div>
  );
}

export function RequirePerm({
  perm,
  children,
}: {
  perm: string;
  children: ReactNode;
}) {
  const allowed = usePermission(perm);
  if (!allowed) {
    return (
      <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 'var(--radius-xl)',
            background: '#fee2e2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px',
          }}
        >
          <ShieldAlert size={24} style={{ color: '#dc2626' }} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
          Access Denied
        </h2>
        <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', maxWidth: 340, margin: '0 auto' }}>
          You do not have the required permission (<code>{perm}</code>) to view this module.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
