import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calculator,
  CheckCircle2,
  Download,
  Eye,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  ConfirmDialog,
  DataTable,
  ErrorState,
  Field,
  FilterBar,
  FormGrid,
  Input,
  Modal,
  PageHeader,
  Pagination,
  RequirePerm,
  SearchInput,
  Select,
  StatCards,
  Textarea,
  type Column,
  withErpColumn,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { usePagedList } from '@/hooks/usePagedList';
import {
  settlementApi,
  type SeparationType,
  type SettlementDto,
  type SettlementPreviewDto,
} from '@/services/settlementApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput, fmtMoneyExact } from '@/utils/format';

const SEPARATION_TYPES: SeparationType[] = [
  'Resignation',
  'Termination',
  'Retirement',
  'ContractEnd',
  'Death',
];

export default function SettlementsPage() {
  return (
    <RequirePerm perm="Settlement.Manage">
      <SettlementsContent />
    </RequirePerm>
  );
}

function SettlementsContent() {
  const qc = useQueryClient();
  const list = usePagedList<{ isFinal: '' | 'true' | 'false' }>({ isFinal: '' });
  const [newOpen, setNewOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState<SettlementDto | null>(null);
  const [finalizeTarget, setFinalizeTarget] = useState<SettlementDto | null>(null);
  const [delTarget, setDelTarget] = useState<SettlementDto | null>(null);

  const q = useQuery({
    queryKey: ['settlements', list.page, list.pageSize, list.debouncedSearch, list.filters],
    queryFn: () =>
      settlementApi
        .getPaged({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          isFinal: list.filters.isFinal === '' ? undefined : list.filters.isFinal === 'true',
        })
        .then((r) => r.data!),
  });

  const finalizeMut = useMutation({
    mutationFn: (id: number) => settlementApi.finalize(id),
    onSuccess: () => {
      toast.success('Settlement finalized; employee deactivated and loans/advances settled');
      setFinalizeTarget(null);
      qc.invalidateQueries({ queryKey: ['settlements'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => settlementApi.removeDraft(id),
    onSuccess: () => {
      toast.success('Settlement draft deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['settlements'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<SettlementDto>[] = [
    {
      key: 'emp',
      header: 'Employee',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{r.employeeName}</div>
          <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
            {r.employeeCode} · {r.departmentName}
          </div>
        </div>
      ),
    },
    { key: 'sep', header: 'Separation', render: (r) => r.separationType },
    { key: 'lwd', header: 'Last Working Day', render: (r) => fmtDate(r.lastWorkingDate) },
    {
      key: 'service',
      header: 'Service',
      align: 'right',
      hideBelow: 'md',
      render: (r) => `${r.yearsOfService} yrs`,
    },
    {
      key: 'net',
      header: 'Net Settlement',
      align: 'right',
      render: (r) => <strong>{fmtMoneyExact(r.netSettlement)}</strong>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.isFinal ? 'success' : 'warning'}>{r.isFinal ? 'Final' : 'Draft'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className="ui-icon-btn"
            title="View Breakdown"
            onClick={() => setViewTarget(r)}
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            className="ui-icon-btn"
            title="Download Letter PDF"
            onClick={() =>
              settlementApi
                .downloadPdf(r.id, `settlement-${r.employeeCode}.pdf`)
                .catch((err) => toast.error(apiError(err)))
            }
          >
            <Download size={14} />
          </button>
          {!r.isFinal && (
            <>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setFinalizeTarget(r)}
                style={{ padding: '4px 10px', fontSize: 12 }}
              >
                <CheckCircle2 size={13} /> Finalize
              </button>
              <button
                type="button"
                className="ui-icon-btn ui-icon-btn-danger"
                title="Delete Draft"
                onClick={() => setDelTarget(r)}
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="ui-page">
      <PageHeader
        title="Full & Final Settlements"
        subtitle="Calculate gratuity, leave encashment, pending salary & recover outstanding loans on separation"
        actions={
          <button
            type="button"
            className="btn-primary"
            onClick={() => setNewOpen(true)}
            style={{ padding: '9px 16px', fontSize: 14 }}
          >
            <Plus size={15} /> New Settlement
          </button>
        }
      />

      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search employee…" />
        <div className="ui-filter-item">
          <Select
            value={list.filters.isFinal}
            onChange={(e) => list.setFilter('isFinal', e.target.value as '' | 'true' | 'false')}
          >
            <option value="">All Statuses</option>
            <option value="false">Draft</option>
            <option value="true">Final</option>
          </Select>
        </div>
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable
            columns={withErpColumn(columns, q.data?.items)}
            data={q.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={q.isLoading}
            emptyTitle="No settlements yet"
            emptyDescription="Create a settlement draft to preview gratuity, leave encashment and loan recoveries."
          />
          {q.data && (
            <Pagination
              page={q.data.page}
              pageSize={q.data.pageSize}
              totalCount={q.data.totalCount}
              totalPages={q.data.totalPages}
              onPageChange={list.setPage}
              onPageSizeChange={list.setPageSize}
            />
          )}
        </>
      )}

      {newOpen && <NewSettlementModal onClose={() => setNewOpen(false)} />}

      {viewTarget && (
        <Modal
          open
          onClose={() => setViewTarget(null)}
          size="md"
          title={`Settlement · ${viewTarget.employeeName}`}
          subtitle={`${viewTarget.employeeCode} · ${viewTarget.separationType} · LWD ${fmtDate(viewTarget.lastWorkingDate)}`}
          footer={
            <>
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  settlementApi
                    .downloadPdf(viewTarget.id, `settlement-${viewTarget.employeeCode}.pdf`)
                    .catch((err) => toast.error(apiError(err)))
                }
                style={{ padding: '8px 16px' }}
              >
                <Download size={14} /> Download Letter PDF
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setViewTarget(null)}
                style={{ padding: '8px 16px' }}
              >
                Close
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <StatCards
              items={[
                { key: 'svc', label: 'Service Years', value: viewTarget.yearsOfService },
                { key: 'grat', label: 'Gratuity', value: fmtMoneyExact(viewTarget.gratuityAmount) },
                { key: 'enc', label: 'Leave Encashment', value: fmtMoneyExact(viewTarget.leaveEncashmentAmount) },
                { key: 'pend', label: 'Pending Salary', value: fmtMoneyExact(viewTarget.pendingSalary) },
              ]}
            />
            <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Less: Outstanding Loan</span>
                <strong>-{fmtMoneyExact(viewTarget.outstandingLoan)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Less: Advance Recovery</span>
                <strong>-{fmtMoneyExact(viewTarget.advanceRecovery)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Less: Other Deductions</span>
                <strong>-{fmtMoneyExact(viewTarget.otherDeductions)}</strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px solid rgba(18,23,24,0.12)',
                  paddingTop: 8,
                  fontSize: 15,
                }}
              >
                <strong>Net Final Settlement</strong>
                <strong>{fmtMoneyExact(viewTarget.netSettlement)}</strong>
              </div>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!finalizeTarget}
        onClose={() => setFinalizeTarget(null)}
        onConfirm={() => finalizeTarget && finalizeMut.mutate(finalizeTarget.id)}
        title={`Finalize settlement for ${finalizeTarget?.employeeName}?`}
        message="Finalizing will EarlyClose any Active loans (waiving remaining installments), mark open advances Recovered, deactivate the employee, and record their separation date."
        confirmLabel="Finalize Settlement"
        danger={false}
        busy={finalizeMut.isPending}
      />

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete draft for ${delTarget?.employeeName}?`}
        message="Soft-delete this draft settlement calculation?"
        busy={delMut.isPending}
      />
    </div>
  );
}

function NewSettlementModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [lwd, setLwd] = useState(() => fmtDateInput(new Date()));
  const [separationType, setSeparationType] = useState<SeparationType>('Resignation');
  const [otherDeductions, setOtherDeductions] = useState('0');
  const [notes, setNotes] = useState('');
  const [preview, setPreview] = useState<SettlementPreviewDto | null>(null);

  const payload = () => ({
    employeeId: employeeId!,
    lastWorkingDate: lwd,
    separationType,
    otherDeductions: Number(otherDeductions) || 0,
    notes: notes.trim() || undefined,
  });

  const calcMut = useMutation({
    mutationFn: () => settlementApi.calculatePreview(payload()),
    onSuccess: (res) => setPreview(res.data ?? null),
    onError: (err) => toast.error(apiError(err)),
  });

  const saveMut = useMutation({
    mutationFn: () => settlementApi.createDraft(payload()),
    onSuccess: () => {
      toast.success('Settlement draft saved');
      qc.invalidateQueries({ queryKey: ['settlements'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="New Full & Final Settlement"
      subtitle="Calculate preview figures before saving a settlement draft"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={!employeeId || !lwd || calcMut.isPending}
            onClick={() => calcMut.mutate()}
            style={{ padding: '8px 16px' }}
          >
            <Calculator size={14} /> {calcMut.isPending ? 'Calculating…' : 'Calculate Preview'}
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!employeeId || !lwd || saveMut.isPending}
            onClick={() => saveMut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            <Save size={14} /> {saveMut.isPending ? 'Saving…' : 'Save Draft'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <FormGrid cols={2}>
          <div style={{ gridColumn: '1 / -1' }}>
            <Field label="Employee" required>
              <EmployeePicker
                value={employeeId}
                onChange={(id) => {
                  setEmployeeId(id);
                  setPreview(null);
                }}
              />
            </Field>
          </div>
          <Field label="Last Working Date" required>
            <Input
              type="date"
              value={lwd}
              onChange={(e) => {
                setLwd(e.target.value);
                setPreview(null);
              }}
            />
          </Field>
          <Field label="Separation Type" required>
            <Select
              value={separationType}
              onChange={(e) => {
                setSeparationType(e.target.value as SeparationType);
                setPreview(null);
              }}
            >
              {SEPARATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Other Deductions (PKR)">
            <Input
              type="number"
              min={0}
              step="0.01"
              value={otherDeductions}
              onChange={(e) => {
                setOtherDeductions(e.target.value);
                setPreview(null);
              }}
            />
          </Field>
          <div style={{ gridColumn: '1 / -1' }}>
            <Field label="Notes">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
        </FormGrid>

        {preview && (
          <div className="card" style={{ padding: 14, background: 'var(--color-linen)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              Preview for {preview.employeeName} ({preview.yearsOfService} yrs · Joined {fmtDate(preview.joiningDate)})
            </div>
            <StatCards
              items={[
                { key: 'grat', label: 'Gratuity', value: fmtMoneyExact(preview.gratuityAmount) },
                {
                  key: 'leave',
                  label: `Leave Enc (${preview.paidLeaveBalanceDays}d)`,
                  value: fmtMoneyExact(preview.leaveEncashmentAmount),
                },
                {
                  key: 'pend',
                  label: `Pending (${preview.pendingSalaryDays}d)`,
                  value: fmtMoneyExact(preview.pendingSalary),
                },
                {
                  key: 'rec',
                  label: 'Loan + Adv + Other',
                  value: fmtMoneyExact(preview.outstandingLoan + preview.advanceRecovery + preview.otherDeductions),
                },
                { key: 'net', label: 'Net Settlement', value: fmtMoneyExact(preview.netSettlement) },
              ]}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
