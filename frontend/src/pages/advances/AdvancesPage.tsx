import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, Edit2, List, Plus, Shield, Trash2, Wallet, X } from 'lucide-react';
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
  SearchInput,
  Select,
  Skeleton,
  Tabs,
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
  type AdvanceDto,
  type AdvanceRuleDto,
  type AdvanceStatus,
  type GradeAdvanceDto,
} from '@/services/loanAdvanceApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtMoneyExact, monthName } from '@/utils/format';

function advanceBadge(status: AdvanceStatus): BadgeVariant {
  switch (status) {
    case 'Approved':
      return 'info';
    case 'Recovered':
      return 'success';
    case 'Pending':
      return 'warning';
    case 'Rejected':
      return 'error';
  }
}

function nextMonthInputDefault(): string {
  const d = new Date();
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

export default function AdvancesPage() {
  const canRequest = usePermission('Advances.Request');
  const canApprove = usePermission('Advances.Approve');
  const canManage = usePermission('Advances.Manage');

  const defaultTab = canRequest ? 'my' : canApprove ? 'approvals' : 'all';
  const [tab, setTab] = useState(defaultTab);
  const [requestOpen, setRequestOpen] = useState(false);

  return (
    <div className="ui-page">
      <PageHeader
        title="Salary Advances"
        subtitle="Request advances, review eligibility caps & approve recovery deductions"
        actions={
          canRequest && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setRequestOpen(true)}
              style={{ padding: '9px 16px', fontSize: 14 }}
            >
              <Plus size={15} /> Request Advance
            </button>
          )
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          ...(canRequest ? [{ key: 'my', label: 'My Advances', icon: <Wallet size={15} /> }] : []),
          ...(canApprove
            ? [{ key: 'approvals', label: 'Approvals', icon: <CheckCircle2 size={15} /> }]
            : []),
          ...(canManage ? [{ key: 'all', label: 'All Advances', icon: <List size={15} /> }] : []),
          ...(canManage ? [{ key: 'rules', label: 'Rules & Limits', icon: <Shield size={15} /> }] : []),
        ]}
      />

      {tab === 'my' && canRequest && <MyAdvancesTab />}
      {tab === 'approvals' && canApprove && <ApprovalsTab />}
      {tab === 'all' && canManage && <AllAdvancesTab />}
      {tab === 'rules' && canManage && <RulesTab />}

      {requestOpen && (
        <RequestAdvanceModal canSelectEmployee={canManage} onClose={() => setRequestOpen(false)} />
      )}
    </div>
  );
}

function MyAdvancesTab() {
  const list = usePagedList<{ status: AdvanceStatus | '' }>({ status: '' });

  const rulesQ = useQuery({
    queryKey: ['advance-rules'],
    queryFn: () => loanAdvanceApi.getAdvanceRules().then((r) => r.data ?? []),
  });

  const q = useQuery({
    queryKey: ['my-advances', list.page, list.pageSize, list.filters],
    queryFn: () =>
      loanAdvanceApi
        .getMyAdvances({
          page: list.page,
          pageSize: list.pageSize,
          status: list.filters.status || undefined,
        })
        .then((r) => r.data!),
  });

  const activeRule = (rulesQ.data ?? []).find((r) => r.isActive);

  const columns: Column<AdvanceDto>[] = [
    { key: 'req', header: 'Requested', render: (r) => fmtDate(r.requestDate) },
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => <strong>{fmtMoneyExact(r.amount)}</strong> },
    {
      key: 'rec',
      header: 'Recovery Month',
      render: (r) => {
        const d = new Date(r.recoveryMonth);
        return monthName(d.getMonth() + 1, d.getFullYear());
      },
    },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={advanceBadge(r.status)}>{r.status}</Badge> },
    {
      key: 'notes',
      header: 'Reason / Note',
      hideBelow: 'md',
      render: (r) => r.rejectionReason || r.reason || '—',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {activeRule && (
        <div
          className="card"
          style={{ padding: '12px 16px', background: 'var(--color-linen)', fontSize: 13 }}
        >
          Eligibility Policy: Minimum <strong>{activeRule.minServiceMonths}</strong> month(s) of
          service, up to <strong>{activeRule.maxAdvancesPerYear}</strong> advance(s) per year.
          Recovery begins after the current month.
        </div>
      )}

      <FilterBar>
        <div className="ui-filter-item">
          <Select
            value={list.filters.status}
            onChange={(e) => list.setFilter('status', e.target.value as AdvanceStatus | '')}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Recovered">Recovered</option>
            <option value="Rejected">Rejected</option>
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
            emptyTitle="No salary advance requests"
            emptyDescription="You have not requested any salary advances yet."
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
    </div>
  );
}

function ApprovalsTab() {
  const qc = useQueryClient();
  const list = usePagedList<Record<string, never>>({});
  const [rejectTarget, setRejectTarget] = useState<AdvanceDto | null>(null);

  const q = useQuery({
    queryKey: ['pending-advance-approvals', list.page, list.pageSize, list.debouncedSearch],
    queryFn: () =>
      loanAdvanceApi
        .getPendingAdvanceApprovals({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
        })
        .then((r) => r.data!),
  });

  const approveMut = useMutation({
    mutationFn: (id: number) => loanAdvanceApi.approveAdvance(id),
    onSuccess: () => {
      toast.success('Advance approved');
      qc.invalidateQueries({ queryKey: ['pending-advance-approvals'] });
      qc.invalidateQueries({ queryKey: ['all-advances'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<AdvanceDto>[] = [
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
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoneyExact(r.amount) },
    {
      key: 'rec',
      header: 'Recovery Month',
      render: (r) => {
        const d = new Date(r.recoveryMonth);
        return monthName(d.getMonth() + 1, d.getFullYear());
      },
    },
    { key: 'reason', header: 'Reason', hideBelow: 'md', render: (r) => r.reason || '—' },
    {
      key: 'actions',
      header: 'Decision',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className="btn-primary"
            disabled={approveMut.isPending}
            onClick={() => approveMut.mutate(r.id)}
            style={{ padding: '5px 10px', fontSize: 12 }}
          >
            <Check size={13} /> Approve
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setRejectTarget(r)}
            style={{ padding: '5px 10px', fontSize: 12, color: '#b91c1c' }}
          >
            <X size={13} /> Reject
          </button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search employee…" />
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
            emptyTitle="No pending advance requests"
            emptyDescription="No pending advance requests need your review."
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

      {rejectTarget && (
        <RejectAdvanceModal advance={rejectTarget} onClose={() => setRejectTarget(null)} />
      )}
    </div>
  );
}

function AllAdvancesTab() {
  const { departments } = useLookups();
  const list = usePagedList<{
    departmentId: string;
    status: AdvanceStatus | '';
    recoveryMonth: string;
  }>({
    departmentId: '',
    status: '',
    recoveryMonth: '',
  });

  const [yStr, mStr] = list.filters.recoveryMonth.split('-');
  const year = yStr ? Number(yStr) : undefined;
  const month = mStr ? Number(mStr) : undefined;

  const q = useQuery({
    queryKey: ['all-advances', list.page, list.pageSize, list.debouncedSearch, list.filters],
    queryFn: () =>
      loanAdvanceApi
        .getAdvances({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          departmentId: list.filters.departmentId ? Number(list.filters.departmentId) : undefined,
          status: list.filters.status || undefined,
          year,
          month,
        })
        .then((r) => r.data!),
  });

  const columns: Column<AdvanceDto>[] = [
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
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoneyExact(r.amount) },
    {
      key: 'rec',
      header: 'Recovery Month',
      render: (r) => {
        const d = new Date(r.recoveryMonth);
        return monthName(d.getMonth() + 1, d.getFullYear());
      },
    },
    { key: 'req', header: 'Requested', hideBelow: 'md', render: (r) => fmtDate(r.requestDate) },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={advanceBadge(r.status)}>{r.status}</Badge> },
    { key: 'approver', header: 'Reviewed By', hideBelow: 'lg', render: (r) => r.approvedByName || '—' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search…" />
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
            onChange={(e) => list.setFilter('status', e.target.value as AdvanceStatus | '')}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Recovered">Recovered</option>
            <option value="Rejected">Rejected</option>
          </Select>
        </div>
        <div className="ui-filter-item">
          <Input
            type="month"
            aria-label="Recovery month filter"
            value={list.filters.recoveryMonth}
            onChange={(e) => list.setFilter('recoveryMonth', e.target.value)}
          />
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
    </div>
  );
}

function RulesTab() {
  const qc = useQueryClient();
  const { grades } = useLookups();
  const [ruleModal, setRuleModal] = useState<{ open: boolean; editing: AdvanceRuleDto | null }>({
    open: false,
    editing: null,
  });
  const [gradeModal, setGradeModal] = useState<{ open: boolean; editing: GradeAdvanceDto | null }>({
    open: false,
    editing: null,
  });
  const [delRule, setDelRule] = useState<AdvanceRuleDto | null>(null);
  const [delGrade, setDelGrade] = useState<GradeAdvanceDto | null>(null);

  const rulesQ = useQuery({
    queryKey: ['advance-rules'],
    queryFn: () => loanAdvanceApi.getAdvanceRules().then((r) => r.data ?? []),
  });

  const gradeQ = useQuery({
    queryKey: ['grade-advances'],
    queryFn: () => loanAdvanceApi.getGradeAdvances().then((r) => r.data ?? []),
  });

  const delRuleMut = useMutation({
    mutationFn: (id: number) => loanAdvanceApi.deleteAdvanceRule(id),
    onSuccess: () => {
      toast.success('Rule deleted');
      setDelRule(null);
      qc.invalidateQueries({ queryKey: ['advance-rules'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const delGradeMut = useMutation({
    mutationFn: (id: number) => loanAdvanceApi.deleteGradeAdvance(id),
    onSuccess: () => {
      toast.success('Grade ceiling deleted');
      setDelGrade(null);
      qc.invalidateQueries({ queryKey: ['grade-advances'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 500 }}>Global Eligibility Rules</h3>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setRuleModal({ open: true, editing: null })}
            style={{ padding: '8px 14px', fontSize: 13 }}
          >
            <Plus size={14} /> Add Rule
          </button>
        </div>
        {rulesQ.isLoading ? (
          <Skeleton height={100} />
        ) : (
          <DataTable
            columns={[
              {
                key: 'svc',
                header: 'Min Service Months',
                render: (r) => `${r.minServiceMonths} month(s)`,
              },
              { key: 'max', header: 'Max Advances / Year', render: (r) => r.maxAdvancesPerYear },
              {
                key: 'active',
                header: 'Status',
                render: (r) => (
                  <Badge variant={r.isActive ? 'success' : 'neutral'}>
                    {r.isActive ? 'Active' : 'Inactive'}
                  </Badge>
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
                      onClick={() => setRuleModal({ open: true, editing: r })}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="ui-icon-btn ui-icon-btn-danger"
                      onClick={() => setDelRule(r)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ),
              },
            ]}
            data={rulesQ.data ?? []}
            rowKey={(r) => r.id}
          />
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 500 }}>Grade Advance Ceilings</h3>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setGradeModal({ open: true, editing: null })}
            style={{ padding: '8px 14px', fontSize: 13 }}
          >
            <Plus size={14} /> Add Grade Ceiling
          </button>
        </div>
        {gradeQ.isLoading ? (
          <Skeleton height={120} />
        ) : (
          <DataTable
            columns={[
              { key: 'grade', header: 'Grade', render: (r) => <strong>{r.gradeName}</strong> },
              {
                key: 'maxAmt',
                header: 'Max Fixed Amount',
                align: 'right',
                render: (r) => fmtMoneyExact(r.maxAmount),
              },
              {
                key: 'pct',
                header: 'Max % of Basic',
                align: 'right',
                render: (r) => `${r.maxPercentOfBasic}%`,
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
                      onClick={() => setGradeModal({ open: true, editing: r })}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="ui-icon-btn ui-icon-btn-danger"
                      onClick={() => setDelGrade(r)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ),
              },
            ]}
            data={gradeQ.data ?? []}
            rowKey={(r) => r.id}
          />
        )}
      </div>

      {ruleModal.open && (
        <AdvanceRuleModal
          existing={ruleModal.editing}
          onClose={() => setRuleModal({ open: false, editing: null })}
        />
      )}
      {gradeModal.open && (
        <GradeAdvanceModal
          existing={gradeModal.editing}
          grades={grades}
          onClose={() => setGradeModal({ open: false, editing: null })}
        />
      )}
      <ConfirmDialog
        open={!!delRule}
        onClose={() => setDelRule(null)}
        onConfirm={() => delRule && delRuleMut.mutate(delRule.id)}
        title="Delete advance rule?"
        message="Remove this advance eligibility rule?"
        busy={delRuleMut.isPending}
      />
      <ConfirmDialog
        open={!!delGrade}
        onClose={() => setDelGrade(null)}
        onConfirm={() => delGrade && delGradeMut.mutate(delGrade.id)}
        title="Delete grade advance limit?"
        message={`Remove advance ceiling for grade ${delGrade?.gradeName}?`}
        busy={delGradeMut.isPending}
      />
    </div>
  );
}

function RequestAdvanceModal({
  canSelectEmployee,
  onClose,
}: {
  canSelectEmployee: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [amount, setAmount] = useState('15000');
  const [recoveryMonth, setRecoveryMonth] = useState(nextMonthInputDefault);
  const [reason, setReason] = useState('');

  const mut = useMutation({
    mutationFn: () =>
      loanAdvanceApi.requestAdvance({
        employeeId: canSelectEmployee && employeeId ? employeeId : null,
        amount: Number(amount),
        recoveryMonth: `${recoveryMonth}-01`,
        reason: reason || undefined,
      }),
    onSuccess: () => {
      toast.success('Advance request submitted');
      qc.invalidateQueries({ queryKey: ['my-advances'] });
      qc.invalidateQueries({ queryKey: ['all-advances'] });
      qc.invalidateQueries({ queryKey: ['pending-advance-approvals'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Request Salary Advance"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!amount || !recoveryMonth || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Submitting…' : 'Submit Request'}
          </button>
        </>
      }
    >
      <FormGrid cols={2}>
        {canSelectEmployee && (
          <div style={{ gridColumn: '1 / -1' }}>
            <Field label="Employee (leave blank for yourself)">
              <EmployeePicker value={employeeId} onChange={setEmployeeId} placeholder="Myself" />
            </Field>
          </div>
        )}
        <Field label="Amount (PKR)" required>
          <Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Recovery Month" required hint="Must be after the current month">
          <Input
            type="month"
            value={recoveryMonth}
            onChange={(e) => setRecoveryMonth(e.target.value)}
          />
        </Field>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Reason">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </div>
      </FormGrid>
    </Modal>
  );
}

function RejectAdvanceModal({
  advance,
  onClose,
}: {
  advance: AdvanceDto;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');

  const mut = useMutation({
    mutationFn: () => loanAdvanceApi.rejectAdvance(advance.id, reason),
    onSuccess: () => {
      toast.success('Advance request rejected');
      qc.invalidateQueries({ queryKey: ['pending-advance-approvals'] });
      qc.invalidateQueries({ queryKey: ['all-advances'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Reject ${advance.employeeName}'s Advance`}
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
            style={{ padding: '8px 18px', background: '#dc2626', color: '#fff' }}
          >
            {mut.isPending ? 'Rejecting…' : 'Reject'}
          </button>
        </>
      }
    >
      <Field label="Rejection Reason">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </Modal>
  );
}

function AdvanceRuleModal({
  existing,
  onClose,
}: {
  existing: AdvanceRuleDto | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [minMonths, setMinMonths] = useState(existing ? String(existing.minServiceMonths) : '3');
  const [maxYear, setMaxYear] = useState(existing ? String(existing.maxAdvancesPerYear) : '3');
  const [isActive, setIsActive] = useState(existing ? existing.isActive : true);

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        minServiceMonths: Number(minMonths),
        maxAdvancesPerYear: Number(maxYear),
        isActive,
      };
      return existing
        ? loanAdvanceApi.updateAdvanceRule(existing.id, payload)
        : loanAdvanceApi.createAdvanceRule(payload);
    },
    onSuccess: () => {
      toast.success('Advance rule saved');
      qc.invalidateQueries({ queryKey: ['advance-rules'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={existing ? 'Edit Advance Rule' : 'Add Advance Rule'}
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
            {mut.isPending ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <FormGrid cols={1}>
        <Field label="Min Service Months" required>
          <Input type="number" min={0} value={minMonths} onChange={(e) => setMinMonths(e.target.value)} />
        </Field>
        <Field label="Max Advances Per Year" required>
          <Input type="number" min={1} value={maxYear} onChange={(e) => setMaxYear(e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={isActive ? 'true' : 'false'} onChange={(e) => setIsActive(e.target.value === 'true')}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </Field>
      </FormGrid>
    </Modal>
  );
}

function GradeAdvanceModal({
  existing,
  grades,
  onClose,
}: {
  existing: GradeAdvanceDto | null;
  grades: Array<{ id: number; name: string }>;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [gradeId, setGradeId] = useState(existing ? String(existing.gradeId) : '');
  const [maxAmount, setMaxAmount] = useState(existing ? String(existing.maxAmount) : '50000');
  const [maxPercent, setMaxPercent] = useState(existing ? String(existing.maxPercentOfBasic) : '50');

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        gradeId: Number(gradeId),
        maxAmount: Number(maxAmount),
        maxPercentOfBasic: Number(maxPercent),
      };
      return existing
        ? loanAdvanceApi.updateGradeAdvance(existing.id, payload)
        : loanAdvanceApi.createGradeAdvance(payload);
    },
    onSuccess: () => {
      toast.success('Grade ceiling saved');
      qc.invalidateQueries({ queryKey: ['grade-advances'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={existing ? 'Edit Grade Advance Limit' : 'Add Grade Advance Limit'}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!gradeId || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <FormGrid cols={1}>
        <Field label="Grade" required>
          <Select value={gradeId} onChange={(e) => setGradeId(e.target.value)}>
            <option value="">Choose grade…</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Max Fixed Amount (PKR)" required>
          <Input type="number" min={1} value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} />
        </Field>
        <Field label="Max % of Basic Salary" required>
          <Input
            type="number"
            min={1}
            max={500}
            value={maxPercent}
            onChange={(e) => setMaxPercent(e.target.value)}
          />
        </Field>
      </FormGrid>
    </Modal>
  );
}
