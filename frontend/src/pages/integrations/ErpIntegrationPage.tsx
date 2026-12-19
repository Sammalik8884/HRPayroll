import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CheckCircle2, CloudOff, Link2, RefreshCw, ShieldCheck, Unplug } from 'lucide-react';
import { Badge, ErrorState, PageHeader, Skeleton, StatCards, type BadgeVariant } from '@/components/ui';
import { usePermission } from '@/hooks/usePermission';
import { EVENT_LABELS, integrationApi, type FinanceSyncEventDto, type SyncStatus } from '@/services/integrationApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtMoneyExact } from '@/utils/format';

const STATUS_BADGE: Record<SyncStatus, { variant: BadgeVariant; label: string }> = {
  StandaloneRecorded: { variant: 'neutral', label: 'Recorded (standalone)' },
  Pending: { variant: 'warning', label: 'Waiting to sync' },
  Synced: { variant: 'info', label: 'In ERP finance' },
  DisbursedInErp: { variant: 'success', label: 'Paid in ERP' },
  Failed: { variant: 'error', label: 'Failed' },
};

function productLabel(p?: string | null) {
  if (!p) return 'your ERP';
  if (p === 'mytecherp') return 'MytechERP';
  if (p === 'fieldzenpro') return 'FieldZenPro';
  return p;
}

export default function ErpIntegrationPage() {
  const qc = useQueryClient();
  const canManage = usePermission('Payroll.Finalize');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['erp-integration-status'],
    queryFn: () => integrationApi.status().then((r) => r.data!),
    refetchInterval: 20000,
  });

  const push = useMutation({
    mutationFn: () => integrationApi.pushPending().then((r) => r.data!),
    onSuccess: (r) => {
      toast.success(
        r.attempted === 0
          ? 'Everything is already in sync.'
          : `Sent ${r.succeeded} of ${r.attempted} finance record(s) to the ERP${r.failed ? ` — ${r.failed} still waiting` : ''}.`
      );
      qc.invalidateQueries({ queryKey: ['erp-integration-status'] });
    },
    onError: (e) => toast.error(apiError(e, 'Could not reach the ERP.')),
  });

  const toggle = useMutation({
    mutationFn: (autoPushFinances: boolean) => integrationApi.updateConnection({ autoPushFinances }).then((r) => r.data!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['erp-integration-status'] }),
    onError: (e) => toast.error(apiError(e)),
  });

  if (isLoading) return <div className="ui-page"><Skeleton height={140} /></div>;
  if (isError || !data) return <div className="ui-page"><ErrorState onRetry={() => refetch()} /></div>;

  const conn = data.connection;
  const connected = data.isConnected && !!conn;
  const product = productLabel(conn?.targetProduct);

  return (
    <div className="ui-page">
      <PageHeader
        title="ERP Finance Sync"
        subtitle={connected ? `Payroll, advances, loans and settlements flow to ${product} automatically` : 'This company runs standalone — everything is recorded here and ready to connect any time'}
        actions={
          connected && canManage ? (
            <button type="button" className="btn-primary" disabled={push.isPending} onClick={() => push.mutate()} style={{ padding: '9px 16px', fontSize: 14 }}>
              <RefreshCw size={15} className={push.isPending ? 'animate-spin' : ''} /> Push &amp; reconcile now
            </button>
          ) : undefined
        }
      />

      <div className="card" style={{ padding: 20, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: connected ? '#e7f6ec' : '#f4f1ed' }}>
          {connected ? <Link2 size={22} color="#067647" /> : <Unplug size={22} color="#6b6b6b" />}
        </div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontWeight: 600, fontSize: 16 }}>{connected ? `Connected to ${product}` : 'Standalone HRM mode'}</div>
          <div style={{ color: 'var(--color-slate)', fontSize: 13, marginTop: 2 }}>
            <ShieldCheck size={13} style={{ verticalAlign: -2 }} /> Workspace “{data.companyName}” (company #{data.companyId}) — your data is isolated from every other company.
          </div>
          {connected && conn?.lastSyncAt && (
            <div style={{ color: 'var(--color-slate)', fontSize: 12, marginTop: 2 }}>Last synced {fmtDate(conn.lastSyncAt)}{conn.lastSyncError ? ` · last error: ${conn.lastSyncError}` : ''}</div>
          )}
        </div>
        {connected && conn?.returnPortalUrl && (
          <a className="btn-ghost" href={conn.returnPortalUrl} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', padding: '9px 14px', fontSize: 14 }}>
            Return to {product} <ArrowUpRight size={14} />
          </a>
        )}
        {connected && canManage && (
          <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!conn?.autoPushFinances} disabled={toggle.isPending} onChange={(e) => toggle.mutate(e.target.checked)} />
            Send finances to ERP automatically
          </label>
        )}
      </div>

      {!connected && (
        <div className="card" style={{ padding: 16, marginTop: 12, fontSize: 14, color: 'var(--color-slate)' }}>
          <CloudOff size={15} style={{ verticalAlign: -3 }} /> To connect, open this company from inside your ERP (Enterprise HRM &amp; Finance hub) — it links this workspace in one click without sharing any other company’s data.
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <StatCards
          items={[
            { key: 'events', label: 'Finance records', value: data.totalEvents, sub: 'payroll · advances · loans · settlements' },
            { key: 'pending', label: 'Waiting to sync', value: data.pendingEvents, sub: connected ? 'sent automatically' : 'kept safely until connected' },
            { key: 'synced', label: 'In ERP finance', value: data.syncedEvents + data.disbursedEvents },
            { key: 'paid', label: 'Paid out in ERP', value: data.disbursedEvents, sub: fmtMoneyExact(data.totalNetDisbursement) + ' total net' },
          ]}
        />
      </div>

      <div className="card" style={{ marginTop: 16, padding: 0, overflowX: 'auto' }}>
        <table className="ui-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--color-parchment)' }}>
              {['Reference', 'Type', 'Gross', 'Net payable', 'Status', 'ERP voucher', 'ERP payout (ARF)', 'Bank / cheque'].map((h) => (
                <th key={h} style={{ padding: '10px 14px', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.recentEvents.length === 0 && (
              <tr><td colSpan={8} style={{ padding: 28, textAlign: 'center', color: 'var(--color-slate)' }}>
                <CheckCircle2 size={16} style={{ verticalAlign: -3 }} /> Nothing yet — finalize a payroll run, approve an advance or issue a loan and it appears here.
              </td></tr>
            )}
            {data.recentEvents.map((e: FinanceSyncEventDto) => {
              const b = STATUS_BADGE[e.syncStatus] ?? STATUS_BADGE.Pending;
              return (
                <tr key={e.id} style={{ borderBottom: '1px solid var(--color-linen)' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 600 }}>{e.referenceCode}<div style={{ fontWeight: 400, fontSize: 12, color: 'var(--color-slate)' }}>{fmtDate(e.createdAt)}</div></td>
                  <td style={{ padding: '10px 14px' }}>{EVENT_LABELS[e.eventType] ?? e.eventType}</td>
                  <td style={{ padding: '10px 14px' }}>{fmtMoneyExact(e.grossAmount)}</td>
                  <td style={{ padding: '10px 14px' }}>{fmtMoneyExact(e.netDisbursementAmount)}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <Badge variant={b.variant}>{b.label}</Badge>
                    {e.lastError && e.syncStatus !== 'Synced' && <div style={{ fontSize: 11, color: '#b42318', maxWidth: 220 }}>{e.lastError}</div>}
                  </td>
                  <td style={{ padding: '10px 14px' }}>{e.externalVoucherNumber ?? '—'}</td>
                  <td style={{ padding: '10px 14px' }}>{e.externalDisbursementRef ?? '—'}</td>
                  <td style={{ padding: '10px 14px' }}>{e.externalChequeOrBankRef ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
