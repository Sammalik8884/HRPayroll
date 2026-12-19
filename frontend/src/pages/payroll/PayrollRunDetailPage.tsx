import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  ConfirmDialog,
  DataTable,
  ErrorState,
  FilterBar,
  PageHeader,
  Pagination,
  RequirePerm,
  SearchInput,
  Select,
  Skeleton,
  StatCards,
  type Column,
} from '@/components/ui';
import { PayslipModal } from '@/components/payroll/PayslipModal';
import { useLookups } from '@/hooks/useLookups';
import { usePagedList } from '@/hooks/usePagedList';
import { usePermission } from '@/hooks/usePermission';
import { payrollApi, type PayrollDetailRowDto } from '@/services/payrollApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtMoneyExact, monthName } from '@/utils/format';

export default function PayrollRunDetailPage() {
  return (
    <RequirePerm perm="Payroll.View">
      <PayrollRunDetailContent />
    </RequirePerm>
  );
}

function PayrollRunDetailContent() {
  const { id } = useParams();
  const runId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { departments } = useLookups();

  const canFinalize = usePermission('Payroll.Finalize');
  const canRun = usePermission('Payroll.Run');

  const list = usePagedList<{ departmentId: string }>({ departmentId: '' });
  const [viewDetailId, setViewDetailId] = useState<number | null>(null);
  const [finalizeConfirm, setFinalizeConfirm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const runQ = useQuery({
    queryKey: ['payroll-run', runId],
    queryFn: () => payrollApi.getRunById(runId).then((r) => r.data!),
    enabled: Number.isFinite(runId),
  });

  const detailsQ = useQuery({
    queryKey: [
      'payroll-run-details',
      runId,
      list.page,
      list.pageSize,
      list.debouncedSearch,
      list.filters.departmentId,
    ],
    queryFn: () =>
      payrollApi
        .getRunDetails(runId, {
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          departmentId: list.filters.departmentId ? Number(list.filters.departmentId) : undefined,
        })
        .then((r) => r.data!),
    enabled: Number.isFinite(runId),
  });

  const finalizeMut = useMutation({
    mutationFn: () => payrollApi.finalizeRun(runId),
    onSuccess: () => {
      toast.success('Payroll finalized; loans, advances, leave encashments & notifications updated');
      setFinalizeConfirm(false);
      qc.invalidateQueries({ queryKey: ['payroll-run', runId] });
      qc.invalidateQueries({ queryKey: ['payroll-runs'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const delMut = useMutation({
    mutationFn: () => payrollApi.deleteRun(runId),
    onSuccess: () => {
      toast.success('Provisional run deleted');
      setDeleteConfirm(false);
      qc.invalidateQueries({ queryKey: ['payroll-runs'] });
      navigate('/payroll');
    },
    onError: (err) => toast.error(apiError(err)),
  });

  if (runQ.isLoading) {
    return (
      <div className="ui-page">
        <Skeleton height={48} />
        <Skeleton height={160} />
      </div>
    );
  }

  if (runQ.isError || !runQ.data) {
    return <ErrorState message={apiError(runQ.error, 'Payroll run not found')} onRetry={() => runQ.refetch()} />;
  }

  const run = runQ.data;
  const periodLabel = monthName(run.month, run.year);

  const handleZip = async () => {
    try {
      await payrollApi.downloadRunZip(
        run.id,
        `payslips-${run.year}-${String(run.month).padStart(2, '0')}.zip`
      );
    } catch (err) {
      toast.error(apiError(err, 'ZIP export failed'));
    }
  };

  const columns: Column<PayrollDetailRowDto>[] = [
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
    { key: 'basic', header: 'Basic', align: 'right', render: (r) => fmtMoneyExact(r.basicSalary) },
    {
      key: 'allow',
      header: 'Allowances',
      align: 'right',
      hideBelow: 'lg',
      render: (r) => fmtMoneyExact(r.totalAllowances),
    },
    {
      key: 'ot',
      header: 'OT',
      align: 'right',
      hideBelow: 'lg',
      render: (r) => fmtMoneyExact(r.overtimeAmount),
    },
    {
      key: 'gross',
      header: 'Gross',
      align: 'right',
      render: (r) => fmtMoneyExact(r.grossSalary),
    },
    {
      key: 'ded',
      header: 'All Deductions',
      align: 'right',
      hideBelow: 'md',
      render: (r) => fmtMoneyExact(r.allDeductionsTotal),
    },
    {
      key: 'net',
      header: 'Net Salary',
      align: 'right',
      render: (r) => <strong>{fmtMoneyExact(r.netSalary)}</strong>,
    },
    {
      key: 'att',
      header: 'P / A',
      hideBelow: 'md',
      render: (r) => `${r.presentDays} / ${r.absentDays}`,
    },
    {
      key: 'actions',
      header: 'Payslip',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setViewDetailId(r.id)}
            style={{ padding: '4px 10px', fontSize: 12 }}
          >
            <FileText size={13} /> View
          </button>
          <button
            type="button"
            className="ui-icon-btn"
            title="Download PDF"
            onClick={() =>
              payrollApi
                .downloadPayslipPdf(
                  r.id,
                  `payslip-${r.employeeCode}-${run.year}-${String(run.month).padStart(2, '0')}.pdf`
                )
                .catch((err) => toast.error(apiError(err)))
            }
          >
            <Download size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="ui-page">
      <PageHeader
        title={`Payroll · ${periodLabel}`}
        subtitle={`Processed ${fmtDate(run.runDate)} by ${run.runByUserId}`}
        actions={
          <>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => navigate('/payroll')}
              style={{ padding: '8px 14px', fontSize: 14 }}
            >
              <ArrowLeft size={15} /> Back
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleZip}
              style={{ padding: '8px 14px', fontSize: 14 }}
            >
              <Archive size={15} /> All Payslips ZIP
            </button>
            {canRun && run.status === 'Provisional' && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setDeleteConfirm(true)}
                style={{ padding: '8px 14px', fontSize: 14, color: '#dc2626' }}
              >
                <Trash2 size={15} /> Delete Provisional
              </button>
            )}
            {canFinalize && run.status === 'Provisional' && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setFinalizeConfirm(true)}
                style={{ padding: '9px 16px', fontSize: 14 }}
              >
                <CheckCircle2 size={15} /> Finalize Payroll
              </button>
            )}
          </>
        }
      />

      <StatCards
        items={[
          {
            key: 'status',
            label: 'Run Status',
            value: run.status,
            sub: run.finalizedAt ? `Finalized ${fmtDate(run.finalizedAt)}` : 'Draft review mode',
          },
          { key: 'emps', label: 'Employees', value: run.employeeCount },
          { key: 'gross', label: 'Total Gross', value: fmtMoneyExact(run.totalGross) },
          { key: 'net', label: 'Total Net', value: fmtMoneyExact(run.totalNet) },
        ]}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Badge variant={run.status === 'Final' ? 'success' : 'warning'}>
          {run.status === 'Final' ? 'Locked & Final' : 'Provisional — Reversible'}
        </Badge>
        {run.notes && <span style={{ fontSize: 13, color: 'rgba(18,23,24,0.65)' }}>{run.notes}</span>}
      </div>

      <FilterBar>
        <SearchInput
          value={list.search}
          onChange={list.setSearch}
          placeholder="Search employee code or name…"
        />
        <div className="ui-filter-item">
          <Select
            value={list.filters.departmentId}
            onChange={(e) => list.setFilter('departmentId', e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
      </FilterBar>

      {detailsQ.isError ? (
        <ErrorState message={apiError(detailsQ.error)} onRetry={() => detailsQ.refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={detailsQ.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={detailsQ.isLoading}
          />
          {detailsQ.data && (
            <Pagination
              page={detailsQ.data.page}
              pageSize={detailsQ.data.pageSize}
              totalCount={detailsQ.data.totalCount}
              totalPages={detailsQ.data.totalPages}
              onPageChange={list.setPage}
              onPageSizeChange={list.setPageSize}
            />
          )}
        </>
      )}

      {viewDetailId && (
        <PayslipModal detailId={viewDetailId} onClose={() => setViewDetailId(null)} />
      )}

      <ConfirmDialog
        open={finalizeConfirm}
        onClose={() => setFinalizeConfirm(false)}
        onConfirm={() => finalizeMut.mutate()}
        title={`Finalize ${periodLabel} Payroll?`}
        message="This locks the payroll run permanently, marks due loan installments as Paid, marks pending advances as Recovered, marks leave encashments Paid, and notifies employees."
        confirmLabel="Finalize Payroll"
        danger={false}
        busy={finalizeMut.isPending}
      />

      <ConfirmDialog
        open={deleteConfirm}
        onClose={() => setDeleteConfirm(false)}
        onConfirm={() => delMut.mutate()}
        title={`Delete provisional ${periodLabel} run?`}
        message="All generated draft payroll lines will be removed so you can make changes and re-run."
        confirmLabel="Delete Provisional"
        busy={delMut.isPending}
      />
    </div>
  );
}
