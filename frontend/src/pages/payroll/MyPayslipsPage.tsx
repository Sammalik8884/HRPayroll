import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Eye } from 'lucide-react';
import {
  DataTable,
  EmptyState,
  ErrorState,
  FilterBar,
  Input,
  PageHeader,
  RequirePerm,
  type Column,
} from '@/components/ui';
import { PayslipModal } from '@/components/payroll/PayslipModal';
import { payrollApi, type MyPayslipItemDto } from '@/services/payrollApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtMoneyExact, monthName } from '@/utils/format';

export default function MyPayslipsPage() {
  return (
    <RequirePerm perm="Payslips.View">
      <MyPayslipsContent />
    </RequirePerm>
  );
}

function MyPayslipsContent() {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [viewId, setViewId] = useState<number | null>(null);

  const q = useQuery({
    queryKey: ['my-payslips', year],
    queryFn: () =>
      payrollApi.getMyPayslips(year ? Number(year) : undefined).then((r) => r.data ?? []),
  });

  const columns: Column<MyPayslipItemDto>[] = [
    {
      key: 'period',
      header: 'Month',
      render: (r) => <strong>{monthName(r.month, r.year)}</strong>,
    },
    { key: 'basic', header: 'Basic', align: 'right', render: (r) => fmtMoneyExact(r.basicSalary) },
    { key: 'gross', header: 'Gross', align: 'right', render: (r) => fmtMoneyExact(r.grossSalary) },
    { key: 'net', header: 'Net Salary', align: 'right', render: (r) => <strong>{fmtMoneyExact(r.netSalary)}</strong> },
    {
      key: 'att',
      header: 'Present / Absent',
      hideBelow: 'md',
      render: (r) => `${r.presentDays} / ${r.absentDays}`,
    },
    { key: 'final', header: 'Finalized On', hideBelow: 'lg', render: (r) => fmtDate(r.finalizedAt) },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setViewId(r.detailId)}
            style={{ padding: '4px 10px', fontSize: 12 }}
          >
            <Eye size={13} /> View
          </button>
          <button
            type="button"
            className="ui-icon-btn"
            title="Download PDF"
            onClick={() =>
              payrollApi
                .downloadPayslipPdf(
                  r.detailId,
                  `payslip-${r.year}-${String(r.month).padStart(2, '0')}.pdf`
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
      <PageHeader title="My Payslips" subtitle="View and download your finalized monthly salary statements" />

      <FilterBar>
        <div className="ui-filter-item">
          <Input
            type="number"
            aria-label="Filter year"
            placeholder="All years"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (q.data ?? []).length === 0 && !q.isLoading ? (
        <EmptyState
          title="No finalized payslips found"
          description="Either no payroll runs have been finalized for this year, or your account is not linked to an employee profile yet."
        />
      ) : (
        <DataTable columns={columns} data={q.data ?? []} rowKey={(r) => r.detailId} loading={q.isLoading} />
      )}

      {viewId && <PayslipModal detailId={viewId} onClose={() => setViewId(null)} />}
    </div>
  );
}
