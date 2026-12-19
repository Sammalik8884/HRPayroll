import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Play, Sliders, Trash2 } from 'lucide-react';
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
  Select,
  Textarea,
  type Column,
  withErpColumn,
} from '@/components/ui';
import { usePagedList } from '@/hooks/usePagedList';
import { usePermission } from '@/hooks/usePermission';
import {
  payrollApi,
  type PayrollRunDto,
  type PayrollRunStatus,
} from '@/services/payrollApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtMoneyExact, monthName } from '@/utils/format';

export default function PayrollPage() {
  return (
    <RequirePerm perm="Payroll.View">
      <PayrollRunsContent />
    </RequirePerm>
  );
}

function PayrollRunsContent() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const canRun = usePermission('Payroll.Run');
  const canSetup = usePermission('PayrollSetup.Manage');

  const list = usePagedList<{ year: string; status: PayrollRunStatus | '' }>({
    year: '',
    status: '',
  });
  const [runOpen, setRunOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<PayrollRunDto | null>(null);

  const q = useQuery({
    queryKey: ['payroll-runs', list.page, list.pageSize, list.filters],
    queryFn: () =>
      payrollApi
        .getRuns({
          page: list.page,
          pageSize: list.pageSize,
          year: list.filters.year ? Number(list.filters.year) : undefined,
          status: list.filters.status || undefined,
        })
        .then((r) => r.data!),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => payrollApi.deleteRun(id),
    onSuccess: () => {
      toast.success('Provisional run deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['payroll-runs'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<PayrollRunDto>[] = [
    {
      key: 'period',
      header: 'Payroll Period',
      render: (r) => (
        <Link
          to={`/payroll/runs/${r.id}`}
          style={{ fontWeight: 600, color: 'var(--color-ink)', textDecoration: 'none' }}
        >
          {monthName(r.month, r.year)}
        </Link>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'Final' ? 'success' : 'warning'}>{r.status}</Badge>
      ),
    },
    { key: 'emps', header: 'Employees', align: 'right', render: (r) => r.employeeCount },
    {
      key: 'gross',
      header: 'Total Gross',
      align: 'right',
      render: (r) => fmtMoneyExact(r.totalGross),
    },
    {
      key: 'net',
      header: 'Total Net',
      align: 'right',
      render: (r) => <strong>{fmtMoneyExact(r.totalNet)}</strong>,
    },
    {
      key: 'runDate',
      header: 'Run Date',
      hideBelow: 'md',
      render: (r) => fmtDate(r.runDate),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => navigate(`/payroll/runs/${r.id}`)}
            style={{ padding: '5px 10px', fontSize: 12 }}
          >
            <Eye size={13} /> Open
          </button>
          {canRun && r.status === 'Provisional' && (
            <button
              type="button"
              className="ui-icon-btn ui-icon-btn-danger"
              title="Delete Provisional Run"
              onClick={() => setDelTarget(r)}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const currentYear = new Date().getFullYear();

  return (
    <div className="ui-page">
      <PageHeader
        title="Payroll Runs"
        subtitle="Generate provisional payroll batches, inspect payslips & finalize salary disbursements"
        actions={
          <>
            {canSetup && (
              <Link
                to="/payroll/setup"
                className="btn-ghost"
                style={{ padding: '9px 14px', fontSize: 14, textDecoration: 'none' }}
              >
                <Sliders size={15} /> Setup
              </Link>
            )}
            {canRun && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setRunOpen(true)}
                style={{ padding: '9px 16px', fontSize: 14 }}
              >
                <Play size={15} /> Run Payroll
              </button>
            )}
          </>
        }
      />

      <FilterBar>
        <div className="ui-filter-item">
          <Input
            type="number"
            placeholder={`Year (e.g. ${currentYear})`}
            value={list.filters.year}
            onChange={(e) => list.setFilter('year', e.target.value)}
          />
        </div>
        <div className="ui-filter-item">
          <Select
            value={list.filters.status}
            onChange={(e) => list.setFilter('status', e.target.value as PayrollRunStatus | '')}
          >
            <option value="">All Statuses</option>
            <option value="Provisional">Provisional</option>
            <option value="Final">Final</option>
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
            emptyTitle="No payroll runs yet"
            emptyDescription="Run your first monthly payroll to generate payslips for active employees."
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

      {runOpen && (
        <RunPayrollModal
          onClose={() => setRunOpen(false)}
          onCreated={(id) => {
            setRunOpen(false);
            navigate(`/payroll/runs/${id}`);
          }}
        />
      )}

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete provisional run for ${delTarget ? monthName(delTarget.month, delTarget.year) : ''}?`}
        message="This permanently removes all computed provisional payslip lines for this month so you can re-run payroll."
        busy={delMut.isPending}
      />
    </div>
  );
}

function RunPayrollModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (runId: number) => void;
}) {
  const qc = useQueryClient();
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [notes, setNotes] = useState('');

  const mut = useMutation({
    mutationFn: () =>
      payrollApi.createRun({
        year: Number(year),
        month: Number(month),
        notes: notes.trim() || undefined,
      }),
    onSuccess: (res) => {
      toast.success('Provisional payroll run completed');
      qc.invalidateQueries({ queryKey: ['payroll-runs'] });
      if (res.data?.id) onCreated(res.data.id);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Run Monthly Payroll"
      subtitle="Creates a Provisional run using the 13-step engine; review before finalizing"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Processing…' : 'Process Provisional Run'}
          </button>
        </>
      }
    >
      <FormGrid cols={2}>
        <Field label="Year" required>
          <Input type="number" min={2000} max={2100} value={year} onChange={(e) => setYear(e.target.value)} />
        </Field>
        <Field label="Month" required>
          <Select value={month} onChange={(e) => setMonth(e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </Select>
        </Field>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Notes">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </FormGrid>
    </Modal>
  );
}
