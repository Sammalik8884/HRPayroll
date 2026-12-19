import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText, Play } from 'lucide-react';
import {
  PageHeader, DataTable, Pagination, Field, Input, Select, FormGrid,
  Badge, Spinner, EmptyState, ErrorState, type Column,
} from '@/components/ui';
import { useLookups } from '@/hooks/useLookups';
import { reportApi, type ReportColumnKind, type ReportDefinition, type ReportParameters } from '@/services/reportApi';
import { payrollApi } from '@/services/payrollApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput, fmtMoneyExact, monthName } from '@/utils/format';

type ReportCell = string | number | boolean | null;
type ReportRow = { idx: number; cells: ReportCell[] };

function formatCell(value: ReportCell, kind: ReportColumnKind): string {
  if (value === null || value === undefined || value === '') return '—';
  if (kind === 'Money') {
    const n = Number(value);
    return Number.isNaN(n) ? String(value) : fmtMoneyExact(n);
  }
  if (kind === 'Date') {
    return fmtDate(String(value));
  }
  if (kind === 'Number') {
    const n = Number(value);
    return Number.isNaN(n) ? String(value) : n.toLocaleString('en-US');
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

const STATUS_OPTIONS_BY_REPORT: Record<string, string[]> = {
  loans: ['Active', 'Closed', 'EarlyClosed'],
  advances: ['Pending', 'Approved', 'Rejected', 'Recovered'],
};

export default function ReportsPage() {
  const lookups = useLookups();
  const now = useMemo(() => new Date(), []);

  const [selectedKey, setSelectedKey] = useState<string>('');
  const [date, setDate] = useState(() => fmtDateInput(now));
  const [year, setYear] = useState(() => String(now.getFullYear()));
  const [month, setMonth] = useState(() => String(now.getMonth() + 1));
  const [runId, setRunId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');

  const [applied, setApplied] = useState<{ key: string; params: ReportParameters } | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [busyFmt, setBusyFmt] = useState<'csv' | 'xlsx' | 'pdf' | null>(null);

  const catalogQ = useQuery({
    queryKey: ['reports-catalog'],
    queryFn: () => reportApi.getCatalog().then((r) => r.data ?? []),
  });

  const runsQ = useQuery({
    queryKey: ['payroll-runs-lookup'],
    queryFn: () => payrollApi.getRuns({ page: 1, pageSize: 100 }).then((r) => r.data?.items ?? []),
  });

  const catalog = catalogQ.data ?? [];

  useEffect(() => {
    if (!selectedKey && catalog.length > 0) {
      setSelectedKey(catalog[0].key);
    }
  }, [catalog, selectedKey]);

  const selectedDef = useMemo(
    () => catalog.find((c) => c.key === selectedKey) ?? null,
    [catalog, selectedKey]
  );

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, ReportDefinition[]>();
    for (const def of catalog) {
      const list = map.get(def.category) ?? [];
      list.push(def);
      map.set(def.category, list);
    }
    return Array.from(map.entries());
  }, [catalog]);

  const needsRunId = !!selectedDef?.params.includes('runId');

  const buildParams = (): ReportParameters | null => {
    if (!selectedDef) return null;
    if (selectedDef.params.includes('runId') && !runId) {
      toast.error('Please select a payroll run before running this report.');
      return null;
    }

    const p: ReportParameters = {};
    if (selectedDef.params.includes('date') && date) p.date = date;
    if (selectedDef.params.includes('year') && year) {
      const y = Number(year);
      if (Number.isFinite(y)) p.year = y;
    }
    if (selectedDef.params.includes('month') && month) {
      const m = Number(month);
      if (Number.isFinite(m)) p.month = m;
    }
    if (selectedDef.params.includes('runId') && runId) p.runId = Number(runId);
    if (selectedDef.params.includes('departmentId') && departmentId) p.departmentId = Number(departmentId);
    if (selectedDef.params.includes('status') && status) p.status = status;
    return p;
  };

  const selectReport = (def: ReportDefinition) => {
    setSelectedKey(def.key);
    setStatus('');
    setApplied(null);
    setPage(1);
  };

  const handleRun = () => {
    if (!selectedDef) return;
    const p = buildParams();
    if (!p) return;
    setPage(1);
    setApplied({ key: selectedDef.key, params: p });
  };

  const handleExport = async (fmt: 'csv' | 'xlsx' | 'pdf') => {
    if (!selectedDef) return;
    const p = buildParams();
    if (!p) return;
    setBusyFmt(fmt);
    try {
      if (fmt === 'csv') await reportApi.downloadCsv(selectedDef.key, p);
      else if (fmt === 'xlsx') await reportApi.downloadExcel(selectedDef.key, p);
      else await reportApi.downloadPdf(selectedDef.key, p);
    } catch (e) {
      toast.error(apiError(e, `Failed to export ${fmt.toUpperCase()}`));
    } finally {
      setBusyFmt(null);
    }
  };

  const previewQ = useQuery({
    queryKey: ['report', applied?.key, applied?.params, page, pageSize],
    queryFn: () =>
      reportApi.preview(applied!.key, { ...applied!.params, page, pageSize }).then((r) => r.data!),
    enabled: !!applied,
  });

  const preview = previewQ.data;

  const indexedRows: ReportRow[] = useMemo(
    () => (preview?.rows ?? []).map((cells, idx) => ({ idx, cells })),
    [preview]
  );

  const columns: Column<ReportRow>[] = useMemo(() => {
    if (!preview) return [];
    return preview.columns.map((col, idx) => ({
      key: col.key || String(idx),
      header: col.header,
      align: col.kind === 'Money' || col.kind === 'Number' ? 'right' : 'left',
      render: (row) => (
        <span style={{ fontVariantNumeric: col.kind === 'Money' || col.kind === 'Number' ? 'tabular-nums' : undefined }}>
          {formatCell(row.cells[idx] ?? null, col.kind)}
        </span>
      ),
    }));
  }, [preview]);

  const statusOptions = selectedDef ? STATUS_OPTIONS_BY_REPORT[selectedDef.key] ?? [] : [];

  return (
    <div className="ui-page">
      <PageHeader
        title="Reports"
        subtitle="Preview and export attendance, payroll, statutory, loan and leave reports"
      />

      {catalogQ.isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <Spinner size={24} />
        </div>
      ) : catalogQ.isError ? (
        <ErrorState
          message={apiError(catalogQ.error, 'Failed to load report catalog')}
          onRetry={() => catalogQ.refetch()}
        />
      ) : catalog.length === 0 ? (
        <EmptyState
          title="No accessible reports"
          description="Your current role does not have permission to view any reports."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Catalog grouped by category */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {groupedCatalog.map(([category, defs]) => (
              <div key={category} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.6, color: 'rgba(18,23,24,0.55)' }}>
                  {category}
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: 10,
                  }}
                >
                  {defs.map((def) => {
                    const active = def.key === selectedDef?.key;
                    return (
                      <button
                        key={def.key}
                        type="button"
                        onClick={() => selectReport(def)}
                        className="card"
                        style={{
                          textAlign: 'left',
                          padding: 14,
                          cursor: 'pointer',
                          border: active ? '2px solid var(--color-ink)' : '1px solid rgba(18,23,24,0.1)',
                          background: active ? 'var(--color-linen)' : 'var(--color-paper)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink)' }}>
                          {def.title}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <Badge variant={active ? 'info' : 'neutral'}>{def.category}</Badge>
                          <span style={{ fontSize: 11, color: 'rgba(18,23,24,0.5)' }}>
                            {def.params.length === 0 ? 'No filters' : def.params.join(', ')}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Selected report parameters + actions */}
          {selectedDef && (
            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <h2 style={{ fontSize: 17, fontWeight: 600, margin: 0 }}>{selectedDef.title}</h2>
                  <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)', margin: '4px 0 0' }}>
                    {selectedDef.category} · Configure filters then preview or export
                  </p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleRun}
                    disabled={previewQ.isFetching || (needsRunId && !runId)}
                    style={{ padding: '8px 16px', fontSize: 13 }}
                  >
                    {previewQ.isFetching ? <Spinner size={14} /> : <Play size={14} />}
                    Run Preview
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => handleExport('csv')}
                    disabled={busyFmt !== null || (needsRunId && !runId)}
                    style={{ padding: '8px 12px', fontSize: 13 }}
                  >
                    {busyFmt === 'csv' ? <Spinner size={14} /> : <Download size={14} />}
                    CSV
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => handleExport('xlsx')}
                    disabled={busyFmt !== null || (needsRunId && !runId)}
                    style={{ padding: '8px 12px', fontSize: 13 }}
                  >
                    {busyFmt === 'xlsx' ? <Spinner size={14} /> : <FileSpreadsheet size={14} />}
                    Excel
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => handleExport('pdf')}
                    disabled={busyFmt !== null || (needsRunId && !runId)}
                    style={{ padding: '8px 12px', fontSize: 13 }}
                  >
                    {busyFmt === 'pdf' ? <Spinner size={14} /> : <FileText size={14} />}
                    PDF
                  </button>
                </div>
              </div>

              {selectedDef.params.length > 0 && (
                <FormGrid cols={3}>
                  {selectedDef.params.includes('date') && (
                    <Field label="Date">
                      <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </Field>
                  )}
                  {selectedDef.params.includes('year') && (
                    <Field label="Year">
                      <Input
                        type="number"
                        min={2000}
                        max={2100}
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                      />
                    </Field>
                  )}
                  {selectedDef.params.includes('month') && (
                    <Field label="Month">
                      <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                          <option key={m} value={m}>
                            {monthName(m)}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {selectedDef.params.includes('runId') && (
                    <Field label="Payroll Run" required>
                      <Select value={runId} onChange={(e) => setRunId(e.target.value)}>
                        <option value="">Select payroll run…</option>
                        {(runsQ.data ?? []).map((r) => (
                          <option key={r.id} value={r.id}>
                            #{r.id} — {monthName(r.month, r.year)} ({r.status})
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {selectedDef.params.includes('departmentId') && (
                    <Field label="Department">
                      <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                        <option value="">All Departments</option>
                        {lookups.departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {selectedDef.params.includes('status') && statusOptions.length > 0 && (
                    <Field label="Status">
                      <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">All Statuses</option>
                        {statusOptions.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}
                </FormGrid>
              )}
            </div>
          )}

          {/* Preview results */}
          {applied && (
            previewQ.isError ? (
              <ErrorState
                message={apiError(previewQ.error, 'Failed to generate report preview')}
                onRetry={() => previewQ.refetch()}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {preview && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>{preview.title}</h3>
                    <span style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)' }}>
                      {preview.subtitle} · {preview.totalRows.toLocaleString('en-US')} rows
                    </span>
                  </div>
                )}

                <DataTable
                  columns={columns}
                  data={indexedRows}
                  rowKey={(row) => row.idx}
                  loading={previewQ.isLoading}
                  emptyTitle="No rows matched"
                  emptyDescription="Try changing the parameters and running again."
                  mobileCard={(row) => {
                    const cols = preview?.columns ?? [];
                    const first = cols[0] ? formatCell(row.cells[0] ?? null, cols[0].kind) : '—';
                    const second = cols[1] ? formatCell(row.cells[1] ?? null, cols[1].kind) : '';
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{first}</div>
                          {second && (
                            <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)' }}>{second}</div>
                          )}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', fontSize: 12 }}>
                          {cols.slice(2).map((col, offset) => {
                            const val = formatCell(row.cells[offset + 2] ?? null, col.kind);
                            return (
                              <div key={col.key || offset}>
                                <span style={{ color: 'rgba(18,23,24,0.55)' }}>{col.header}: </span>
                                <strong>{val}</strong>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }}
                />

                {preview?.totals && preview.totals.length > 0 && (
                  <div className="card" style={{ padding: 14, background: 'var(--color-linen)' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'rgba(18,23,24,0.65)' }}>
                      REPORT TOTALS
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: 10,
                      }}
                    >
                      {preview.columns.map((col, idx) => {
                        const raw = preview.totals?.[idx];
                        if (raw === null || raw === undefined || raw === '') return null;
                        return (
                          <div key={col.key || idx} style={{ fontSize: 13 }}>
                            <div style={{ fontSize: 11, color: 'rgba(18,23,24,0.55)' }}>{col.header}</div>
                            <div style={{ fontWeight: 600 }}>{formatCell(raw, col.kind)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {preview && (
                  <Pagination
                    page={preview.page}
                    pageSize={preview.pageSize}
                    totalCount={preview.totalRows}
                    totalPages={preview.totalPages}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                  />
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
