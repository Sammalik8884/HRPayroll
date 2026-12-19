import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Eye, Plus, XCircle } from 'lucide-react';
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
  Skeleton,
  StatCards,
  Textarea,
  type BadgeVariant,
  type Column,
  withErpColumn,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { useLookups } from '@/hooks/useLookups';
import { usePagedList } from '@/hooks/usePagedList';
import { usePermission } from '@/hooks/usePermission';
import {
  loanAdvanceApi,
  type LoanListDto,
  type LoanStatus,
} from '@/services/loanAdvanceApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput, fmtMoneyExact } from '@/utils/format';

function loanBadge(status: LoanStatus): BadgeVariant {
  switch (status) {
    case 'Active':
      return 'warning';
    case 'Closed':
      return 'success';
    case 'EarlyClosed':
      return 'info';
  }
}

function previewInstallmentSchedule(
  totalAmount: number,
  installmentCount: number,
  firstDueDate: string
) {
  if (!Number.isFinite(totalAmount) || totalAmount <= 0 || installmentCount < 1 || !firstDueDate) {
    return [];
  }
  const count = Math.min(Math.floor(installmentCount), 120);
  const baseAmount = Math.floor((totalAmount / count) * 100) / 100;
  const start = new Date(`${firstDueDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return [];

  const rows: Array<{ number: number; dueDate: string; amount: number }> = [];
  let allocated = 0;
  for (let i = 0; i < count; i++) {
    const amount = i === count - 1 ? Number((totalAmount - allocated).toFixed(2)) : baseAmount;
    allocated += amount;
    const due = new Date(start.getFullYear(), start.getMonth() + i, start.getDate());
    rows.push({ number: i + 1, dueDate: fmtDateInput(due), amount });
  }
  return rows;
}

export default function LoansPage() {
  return (
    <RequirePerm perm="Loans.View">
      <LoansContent />
    </RequirePerm>
  );
}

function LoansContent() {
  const canManage = usePermission('Loans.Manage');
  const { departments } = useLookups();
  const list = usePagedList<{ departmentId: string; status: LoanStatus | '' }>({
    departmentId: '',
    status: '',
  });
  const [issueOpen, setIssueOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const q = useQuery({
    queryKey: ['loans', list.page, list.pageSize, list.debouncedSearch, list.filters],
    queryFn: () =>
      loanAdvanceApi
        .getLoans({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          departmentId: list.filters.departmentId ? Number(list.filters.departmentId) : undefined,
          status: list.filters.status || undefined,
        })
        .then((r) => r.data!),
  });

  const columns: Column<LoanListDto>[] = [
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
    {
      key: 'amount',
      header: 'Principal',
      align: 'right',
      render: (r) => fmtMoneyExact(r.loanAmount),
    },
    {
      key: 'balance',
      header: 'Remaining',
      align: 'right',
      render: (r) => <strong>{fmtMoneyExact(r.remainingBalance)}</strong>,
    },
    {
      key: 'inst',
      header: 'Installments',
      hideBelow: 'md',
      render: (r) =>
        `${r.totalInstallments - r.remainingInstallments} / ${r.totalInstallments} (${fmtMoneyExact(r.installmentAmount)}/mo)`,
    },
    {
      key: 'dates',
      header: 'Issue / End',
      hideBelow: 'lg',
      render: (r) => `${fmtDate(r.issueDate)} → ${fmtDate(r.endDate)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant={loanBadge(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setDetailId(r.id)}
          style={{ padding: '5px 10px', fontSize: 12 }}
        >
          <Eye size={13} /> Schedule
        </button>
      ),
    },
  ];

  return (
    <div className="ui-page">
      <PageHeader
        title="Loans"
        subtitle="Employee loans, monthly installment schedules & early settlement tracking"
        actions={
          canManage && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setIssueOpen(true)}
              style={{ padding: '9px 16px', fontSize: 14 }}
            >
              <Plus size={15} /> Issue Loan
            </button>
          )
        }
      />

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
        <div className="ui-filter-item">
          <Select
            value={list.filters.status}
            onChange={(e) => list.setFilter('status', e.target.value as LoanStatus | '')}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Closed">Closed</option>
            <option value="EarlyClosed">EarlyClosed</option>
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

      {issueOpen && <IssueLoanModal onClose={() => setIssueOpen(false)} />}
      {detailId && (
        <LoanDetailModal
          loanId={detailId}
          canManage={canManage}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>
  );
}

function IssueLoanModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const today = fmtDateInput(new Date());
  const nextMonthFirst = (() => {
    const d = new Date();
    return fmtDateInput(new Date(d.getFullYear(), d.getMonth() + 1, 1));
  })();

  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [loanAmount, setLoanAmount] = useState('120000');
  const [installments, setInstallments] = useState('12');
  const [issueDate, setIssueDate] = useState(today);
  const [firstDueDate, setFirstDueDate] = useState(nextMonthFirst);
  const [notes, setNotes] = useState('');

  const preview = useMemo(
    () => previewInstallmentSchedule(Number(loanAmount), Number(installments), firstDueDate),
    [loanAmount, installments, firstDueDate]
  );

  const mut = useMutation({
    mutationFn: () =>
      loanAdvanceApi.createLoan({
        employeeId: employeeId!,
        loanAmount: Number(loanAmount),
        totalInstallments: Number(installments),
        issueDate,
        firstDueDate,
        notes: notes || undefined,
      }),
    onSuccess: () => {
      toast.success('Loan issued and schedule generated');
      qc.invalidateQueries({ queryKey: ['loans'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Issue Employee Loan"
      subtitle="Equal monthly installments; any rounding remainder is assigned to the final installment"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!employeeId || preview.length === 0 || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Issuing…' : 'Issue Loan'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <FormGrid cols={2}>
          <div style={{ gridColumn: '1 / -1' }}>
            <Field label="Employee" required>
              <EmployeePicker value={employeeId} onChange={setEmployeeId} />
            </Field>
          </div>
          <Field label="Loan Amount (PKR)" required>
            <Input
              type="number"
              min={1}
              step="0.01"
              value={loanAmount}
              onChange={(e) => setLoanAmount(e.target.value)}
            />
          </Field>
          <Field label="Number of Installments" required>
            <Input
              type="number"
              min={1}
              max={120}
              value={installments}
              onChange={(e) => setInstallments(e.target.value)}
            />
          </Field>
          <Field label="Issue Date" required>
            <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
          </Field>
          <Field label="First Installment Due Date" required>
            <Input
              type="date"
              value={firstDueDate}
              onChange={(e) => setFirstDueDate(e.target.value)}
            />
          </Field>
          <div style={{ gridColumn: '1 / -1' }}>
            <Field label="Notes">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
        </FormGrid>

        {preview.length > 0 && (
          <div
            style={{
              border: '1px solid rgba(18,23,24,0.1)',
              borderRadius: 'var(--radius-cards)',
              padding: 12,
              background: 'var(--color-linen)',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
              Installment Schedule Preview ({preview.length} installments)
            </div>
            <div style={{ maxHeight: 180, overflowY: 'auto', overflowX: 'auto' }}>
              <table className="ui-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Due Date</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row) => (
                    <tr key={row.number}>
                      <td>{row.number}</td>
                      <td>{fmtDate(row.dueDate)}</td>
                      <td style={{ textAlign: 'right' }}>{fmtMoneyExact(row.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function LoanDetailModal({
  loanId,
  canManage,
  onClose,
}: {
  loanId: number;
  canManage: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [confirmEarly, setConfirmEarly] = useState(false);

  const q = useQuery({
    queryKey: ['loan', loanId],
    queryFn: () => loanAdvanceApi.getLoanById(loanId).then((r) => r.data!),
  });

  const payMut = useMutation({
    mutationFn: () => loanAdvanceApi.payNextInstallment(loanId),
    onSuccess: () => {
      toast.success('Next installment marked paid');
      qc.invalidateQueries({ queryKey: ['loan', loanId] });
      qc.invalidateQueries({ queryKey: ['loans'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const closeMut = useMutation({
    mutationFn: () => loanAdvanceApi.earlyCloseLoan(loanId, 'Settled early via Loans page'),
    onSuccess: () => {
      toast.success('Loan closed early & remaining installments waived');
      setConfirmEarly(false);
      qc.invalidateQueries({ queryKey: ['loan', loanId] });
      qc.invalidateQueries({ queryKey: ['loans'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const loan = q.data;

  return (
    <>
      <Modal
        open
        onClose={onClose}
        size="lg"
        title={loan ? `Loan #${loan.id} · ${loan.employeeName}` : `Loan #${loanId}`}
        subtitle={loan ? `${loan.employeeCode} · ${loan.departmentName}` : undefined}
        footer={
          <>
            {canManage && loan?.status === 'Active' && (
              <>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setConfirmEarly(true)}
                  disabled={closeMut.isPending}
                  style={{ padding: '8px 14px', color: '#b45309' }}
                >
                  <XCircle size={15} /> Early Close
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => payMut.mutate()}
                  disabled={payMut.isPending}
                  style={{ padding: '8px 16px' }}
                >
                  <CheckCircle2 size={15} />{' '}
                  {payMut.isPending ? 'Recording…' : 'Pay Next Installment'}
                </button>
              </>
            )}
            <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
              Close
            </button>
          </>
        }
      >
        {q.isLoading ? (
          <Skeleton height={220} />
        ) : q.isError || !loan ? (
          <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <StatCards
              items={[
                { key: 'principal', label: 'Principal', value: fmtMoneyExact(loan.loanAmount) },
                { key: 'rem', label: 'Remaining Balance', value: fmtMoneyExact(loan.remainingBalance) },
                {
                  key: 'inst',
                  label: 'Remaining Inst.',
                  value: `${loan.remainingInstallments} / ${loan.totalInstallments}`,
                },
                { key: 'status', label: 'Status', value: loan.status },
              ]}
            />

            <DataTable
              columns={[
                { key: 'num', header: '#', render: (i) => i.installmentNumber },
                { key: 'due', header: 'Due Date', render: (i) => fmtDate(i.dueDate) },
                {
                  key: 'amt',
                  header: 'Amount',
                  align: 'right',
                  render: (i) => fmtMoneyExact(i.amount),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (i) =>
                    i.isPaid ? (
                      <Badge variant="success">Paid</Badge>
                    ) : i.isWaived ? (
                      <Badge variant="info">Waived</Badge>
                    ) : (
                      <Badge variant="warning">Pending</Badge>
                    ),
                },
                { key: 'paidDate', header: 'Paid On', render: (i) => fmtDate(i.paidDate) },
              ]}
              data={loan.installments}
              rowKey={(i) => i.id}
            />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmEarly}
        onClose={() => setConfirmEarly(false)}
        onConfirm={() => closeMut.mutate()}
        title="Early close this loan?"
        message="This will mark remaining installments as waived, zero out the remaining balance, and mark the loan EarlyClosed."
        confirmLabel="Early Close Loan"
        busy={closeMut.isPending}
      />
    </>
  );
}
