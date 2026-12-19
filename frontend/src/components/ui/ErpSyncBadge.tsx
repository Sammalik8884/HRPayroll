import { Badge, type BadgeVariant } from './Feedback';
import type { Column } from './DataTable';

export interface ErpTracked {
  erpSyncStatus?: string | null;
  erpVoucherNumber?: string | null;
  erpDisbursementRef?: string | null;
  erpPaymentReference?: string | null;
}

const MAP: Record<string, { variant: BadgeVariant; label: string }> = {
  Pending: { variant: 'warning', label: 'Waiting for ERP' },
  Synced: { variant: 'info', label: 'In ERP finance' },
  Disbursed: { variant: 'success', label: 'Paid in ERP' },
};

/** Shows where a payroll / advance / loan / settlement is in the connected ERP. Renders nothing in standalone mode. */
export function ErpSyncBadge({ row }: { row: ErpTracked }) {
  const s = row.erpSyncStatus;
  if (!s || s === 'Standalone') return null;
  const m = MAP[s] ?? { variant: 'neutral' as BadgeVariant, label: s };
  return (
    <div style={{ display: 'grid', gap: 2 }}>
      <Badge variant={m.variant}>{m.label}</Badge>
      {(row.erpVoucherNumber || row.erpDisbursementRef) && (
        <span style={{ fontSize: 11, color: 'var(--color-slate)' }}>
          {[row.erpVoucherNumber, row.erpDisbursementRef].filter(Boolean).join(' · ')}
        </span>
      )}
      {row.erpPaymentReference && <span style={{ fontSize: 11, color: 'var(--color-slate)' }}>{row.erpPaymentReference}</span>}
    </div>
  );
}

/** Appends an "ERP" column only when at least one visible row is connected — keeps standalone screens untouched. */
export function withErpColumn<T extends ErpTracked>(columns: Column<T>[], rows?: T[]): Column<T>[] {
  if (!rows?.some((r) => r.erpSyncStatus && r.erpSyncStatus !== 'Standalone')) return columns;
  return [...columns, { key: 'erp-sync', header: 'ERP', hideBelow: 'md', render: (r: T) => <ErpSyncBadge row={r} /> }];
}