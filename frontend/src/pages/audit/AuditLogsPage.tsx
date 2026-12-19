import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import {
  PageHeader, FilterBar, SearchInput, DataTable, Pagination, Input, Select, Modal,
  Badge, ErrorState, type BadgeVariant, type Column,
} from '@/components/ui';
import { usePagedList } from '@/hooks/usePagedList';
import { auditApi, type AuditLogDto } from '@/services/auditApi';
import { apiError, fmtDate } from '@/utils/format';

const ACTION_VARIANTS: Record<string, BadgeVariant> = {
  Created: 'success',
  Updated: 'info',
  Deleted: 'error',
};

function tryParseObject(raw?: string | null): Record<string, unknown> | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function formatJsonValue(val: unknown): string {
  if (val === undefined) return '—';
  if (val === null) return 'null';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

export default function AuditLogsPage() {
  const { page, setPage, pageSize, setPageSize, search, debouncedSearch, setSearch, filters, setFilter } =
    usePagedList<{
      entityName: string;
      action: string;
      changedBy: string;
      fromDate: string;
      toDate: string;
    }>({
      entityName: '',
      action: '',
      changedBy: '',
      fromDate: '',
      toDate: '',
    });

  const [selected, setSelected] = useState<AuditLogDto | null>(null);

  const entitiesQ = useQuery({
    queryKey: ['audit-entities'],
    queryFn: () => auditApi.getEntities().then((r) => r.data ?? []),
  });

  const logsQ = useQuery({
    queryKey: ['audit-logs', page, pageSize, debouncedSearch, filters],
    queryFn: () =>
      auditApi
        .getPaged({
          page,
          pageSize,
          search: debouncedSearch || undefined,
          entityName: filters.entityName || undefined,
          action: filters.action || undefined,
          changedBy: filters.changedBy || undefined,
          fromDate: filters.fromDate || undefined,
          toDate: filters.toDate || undefined,
        })
        .then((r) => r.data!),
  });

  const columns: Column<AuditLogDto>[] = [
    {
      key: 'changedAt',
      header: 'Timestamp',
      render: (a) => (
        <span style={{ fontSize: 13 }}>
          {fmtDate(a.changedAt)}
        </span>
      ),
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (a) => (
        <div>
          <div style={{ fontWeight: 500 }}>{a.entityName}</div>
          <code style={{ fontSize: 11, color: 'rgba(18,23,24,0.55)' }}>#{a.entityId}</code>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (a) => <Badge variant={ACTION_VARIANTS[a.action] ?? 'neutral'}>{a.action}</Badge>,
    },
    {
      key: 'changedBy',
      header: 'Changed By',
      hideBelow: 'md',
      render: (a) => <span>{a.changedBy || 'System'}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (a) => (
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setSelected(a)}
          style={{ padding: '6px 12px', fontSize: 12 }}
        >
          <Eye size={14} /> View
        </button>
      ),
    },
  ];

  const diffData = useMemo(() => {
    if (!selected) return null;
    const oldObj = tryParseObject(selected.oldValues);
    const newObj = tryParseObject(selected.newValues);
    const canCompareObjects = (oldObj !== null || !selected.oldValues) && newObj !== null;
    if (!canCompareObjects) {
      return {
        mode: 'raw' as const,
        oldRaw: selected.oldValues ?? '',
        newRaw: selected.newValues ?? '',
      };
    }

    const keys = Array.from(
      new Set([...(oldObj ? Object.keys(oldObj) : []), ...(newObj ? Object.keys(newObj) : [])])
    ).sort();

    return {
      mode: 'table' as const,
      rows: keys.map((k) => {
        const oVal = oldObj ? oldObj[k] : undefined;
        const nVal = newObj ? newObj[k] : undefined;
        const changed = JSON.stringify(oVal) !== JSON.stringify(nVal);
        return { key: k, oldText: formatJsonValue(oVal), newText: formatJsonValue(nVal), changed };
      }),
    };
  }, [selected]);

  const paged = logsQ.data;
  const rows = paged?.items ?? [];

  return (
    <div className="ui-page">
      <PageHeader
        title="Audit Log"
        subtitle={paged ? `${paged.totalCount} audit entries` : 'Track all data creations, updates and deletions'}
      />

      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search entity, ID or user…" />
        <div className="ui-filter-item">
          <Select value={filters.entityName} onChange={(e) => setFilter('entityName', e.target.value)}>
            <option value="">All Entities</option>
            {(entitiesQ.data ?? []).map((en) => (
              <option key={en} value={en}>
                {en}
              </option>
            ))}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Select value={filters.action} onChange={(e) => setFilter('action', e.target.value)}>
            <option value="">All Actions</option>
            <option value="Created">Created</option>
            <option value="Updated">Updated</option>
            <option value="Deleted">Deleted</option>
          </Select>
        </div>
        <div className="ui-filter-item">
          <Input
            placeholder="Changed by…"
            value={filters.changedBy}
            onChange={(e) => setFilter('changedBy', e.target.value)}
          />
        </div>
        <div className="ui-filter-item">
          <Input
            type="date"
            aria-label="From date"
            value={filters.fromDate}
            onChange={(e) => setFilter('fromDate', e.target.value)}
          />
        </div>
        <div className="ui-filter-item">
          <Input
            type="date"
            aria-label="To date"
            value={filters.toDate}
            onChange={(e) => setFilter('toDate', e.target.value)}
          />
        </div>
      </FilterBar>

      {logsQ.isError ? (
        <ErrorState
          message={apiError(logsQ.error, 'Failed to load audit logs')}
          onRetry={() => logsQ.refetch()}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(a) => a.id}
            loading={logsQ.isLoading}
            emptyTitle="No audit entries found"
            emptyDescription="Adjust your filters to inspect historical changes."
            mobileCard={(a) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.entityName} #{a.entityId}</div>
                    <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)' }}>
                      {a.changedBy || 'System'} · {fmtDate(a.changedAt)}
                    </div>
                  </div>
                  <Badge variant={ACTION_VARIANTS[a.action] ?? 'neutral'}>{a.action}</Badge>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setSelected(a)}
                    style={{ padding: '6px 12px', fontSize: 12 }}
                  >
                    <Eye size={14} /> View Diff
                  </button>
                </div>
              </div>
            )}
          />

          {paged && (
            <Pagination
              page={paged.page}
              pageSize={paged.pageSize}
              totalCount={paged.totalCount}
              totalPages={paged.totalPages}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.entityName} #${selected.entityId} — ${selected.action}` : 'Audit Details'}
        subtitle={
          selected ? `By ${selected.changedBy || 'System'} on ${fmtDate(selected.changedAt)}` : undefined
        }
        size="lg"
        footer={
          <button type="button" className="btn-ghost" onClick={() => setSelected(null)} style={{ padding: '8px 16px', fontSize: 14 }}>
            Close
          </button>
        }
      >
        {diffData?.mode === 'table' && (
          <div style={{ overflowX: 'auto' }}>
            <table className="ui-table" style={{ minWidth: 480 }}>
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Old</th>
                  <th>New</th>
                </tr>
              </thead>
              <tbody>
                {diffData.rows.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: 'rgba(18,23,24,0.55)' }}>
                      No field values recorded.
                    </td>
                  </tr>
                ) : (
                  diffData.rows.map((r) => (
                    <tr
                      key={r.key}
                      style={{
                        background: r.changed ? 'rgba(255, 224, 150, 0.28)' : undefined,
                      }}
                    >
                      <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.key}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-word' }}>{r.oldText}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-word', fontWeight: r.changed ? 600 : 400 }}>
                        {r.newText}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {diffData?.mode === 'raw' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Old Values</div>
              <pre
                style={{
                  background: 'var(--color-linen)',
                  padding: 12,
                  borderRadius: 8,
                  fontSize: 12,
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {diffData.oldRaw || '—'}
              </pre>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>New Values</div>
              <pre
                style={{
                  background: 'var(--color-linen)',
                  padding: 12,
                  borderRadius: 8,
                  fontSize: 12,
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {diffData.newRaw || '—'}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
