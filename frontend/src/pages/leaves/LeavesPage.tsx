import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Calendar,
  CalendarCheck,
  Check,
  Coins,
  Layers,
  List,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Badge,
  ConfirmDialog,
  DataTable,
  EmptyState,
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
  StatCards,
  Tabs,
  Textarea,
  type BadgeVariant,
  type Column,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { useLookups } from '@/hooks/useLookups';
import { usePagedList } from '@/hooks/usePagedList';
import { usePermission } from '@/hooks/usePermission';
import {
  leaveApi,
  type EmployeeLeaveDto,
  type GradeLeaveDto,
  type LeaveEncashDto,
  type LeaveForwardDto,
  type LeaveStatus,
} from '@/services/leaveApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput, fmtMoneyExact } from '@/utils/format';

function leaveBadge(status: LeaveStatus): BadgeVariant {
  switch (status) {
    case 'Approved':
      return 'success';
    case 'Pending':
      return 'warning';
    case 'Rejected':
      return 'error';
    default:
      return 'neutral';
  }
}

export default function LeavesPage() {
  const canApply = usePermission('Leave.Apply');
  const canApprove = usePermission('Leave.Approve');
  const canView = usePermission('Leave.View');
  const canManage = usePermission('Leave.Manage');

  const defaultTab = canApply ? 'my' : canApprove ? 'approvals' : 'all';
  const [tab, setTab] = useState(defaultTab);
  const [applyOpen, setApplyOpen] = useState(false);

  return (
    <div className="ui-page">
      <PageHeader
        title="Leave Management"
        subtitle="Leave balances, requests, hierarchy approvals, grade quotas & year-end carry-forward"
        actions={
          canApply && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setApplyOpen(true)}
              style={{ padding: '9px 16px', fontSize: 14 }}
            >
              <Plus size={15} /> Apply Leave
            </button>
          )
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          ...(canApply ? [{ key: 'my', label: 'My Leaves', icon: <Calendar size={15} /> }] : []),
          ...(canApprove
            ? [{ key: 'approvals', label: 'Approvals', icon: <CalendarCheck size={15} /> }]
            : []),
          ...(canView ? [{ key: 'all', label: 'All Leaves', icon: <List size={15} /> }] : []),
          ...(canManage
            ? [
                { key: 'quotas', label: 'Grade Quotas', icon: <Layers size={15} /> },
                { key: 'yearend', label: 'Year-End & Encash', icon: <Coins size={15} /> },
              ]
            : []),
        ]}
      />

      {tab === 'my' && canApply && <MyLeavesTab onOpenApply={() => setApplyOpen(true)} />}
      {tab === 'approvals' && canApprove && <ApprovalsTab />}
      {tab === 'all' && canView && <AllLeavesTab canApprove={canApprove} canManage={canManage} />}
      {tab === 'quotas' && canManage && <GradeQuotasTab />}
      {tab === 'yearend' && canManage && <YearEndTab />}

      {applyOpen && (
        <ApplyLeaveModal canSelectEmployee={canManage} onClose={() => setApplyOpen(false)} />
      )}
    </div>
  );
}

function MyLeavesTab({ onOpenApply }: { onOpenApply: () => void }) {
  const qc = useQueryClient();
  const year = new Date().getFullYear();
  const list = usePagedList<{ status: LeaveStatus | '' }>({ status: '' });
  const [cancelTarget, setCancelTarget] = useState<EmployeeLeaveDto | null>(null);

  const balQ = useQuery({
    queryKey: ['my-leave-balance', year],
    queryFn: () => leaveApi.getMyBalance(year).then((r) => r.data!),
    retry: false,
  });

  const listQ = useQuery({
    queryKey: ['my-leaves', list.page, list.pageSize, list.filters],
    queryFn: () =>
      leaveApi
        .getMy({
          page: list.page,
          pageSize: list.pageSize,
          status: list.filters.status || undefined,
        })
        .then((r) => r.data!),
  });

  const cancelMut = useMutation({
    mutationFn: (id: number) => leaveApi.cancel(id),
    onSuccess: () => {
      toast.success('Leave request cancelled');
      setCancelTarget(null);
      qc.invalidateQueries({ queryKey: ['my-leaves'] });
      qc.invalidateQueries({ queryKey: ['my-leave-balance'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const isUnlinked =
    balQ.isError &&
    apiError(balQ.error).toLowerCase().includes('not linked to an employee');

  if (isUnlinked) {
    return (
      <EmptyState
        title="No employee profile linked"
        description="Your user account is not linked to an employee record yet, so self-service leave balances are unavailable. Ask an administrator to link your user account."
      />
    );
  }

  const columns: Column<EmployeeLeaveDto>[] = [
    {
      key: 'type',
      header: 'Leave Type',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{r.leaveTypeName}</div>
          <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
            {r.isPaid ? 'Paid' : 'Unpaid'}
          </div>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Dates',
      render: (r) => `${fmtDate(r.startDate)} → ${fmtDate(r.endDate)}`,
    },
    {
      key: 'days',
      header: 'Days',
      align: 'right',
      render: (r) => `${r.totalDays}${r.isHalfDay ? ' (Half)' : ''}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant={leaveBadge(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'reason',
      header: 'Notes',
      hideBelow: 'md',
      render: (r) => r.rejectionReason || r.reason || '—',
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) =>
        r.status === 'Pending' || r.status === 'Approved' ? (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setCancelTarget(r)}
            style={{ padding: '5px 10px', fontSize: 12 }}
          >
            Cancel
          </button>
        ) : null,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {balQ.isLoading ? (
        <Skeleton height={86} />
      ) : balQ.data ? (
        <StatCards
          items={balQ.data.balances.map((b) => ({
            key: String(b.leaveTypeId),
            label: b.leaveTypeName,
            value: `${b.remaining} / ${b.totalEntitled}`,
            sub: `Used: ${b.used} · Pending: ${b.pending}`,
          }))}
        />
      ) : null}

      <FilterBar>
        <div className="ui-filter-item">
          <Select
            value={list.filters.status}
            onChange={(e) => list.setFilter('status', e.target.value as LeaveStatus | '')}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </Select>
        </div>
      </FilterBar>

      {listQ.isError ? (
        <ErrorState message={apiError(listQ.error)} onRetry={() => listQ.refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={listQ.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={listQ.isLoading}
            emptyTitle="No leave requests yet"
            emptyDescription="Submit your first leave request when you need time off."
            emptyAction={
              <button
                type="button"
                className="btn-primary"
                onClick={onOpenApply}
                style={{ padding: '8px 16px', fontSize: 14 }}
              >
                <Plus size={14} /> Apply Leave
              </button>
            }
          />
          {listQ.data && (
            <Pagination
              page={listQ.data.page}
              pageSize={listQ.data.pageSize}
              totalCount={listQ.data.totalCount}
              totalPages={listQ.data.totalPages}
              onPageChange={list.setPage}
              onPageSizeChange={list.setPageSize}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelTarget && cancelMut.mutate(cancelTarget.id)}
        title="Cancel leave request?"
        message={
          cancelTarget
            ? `Cancel your ${cancelTarget.leaveTypeName} (${fmtDate(cancelTarget.startDate)} → ${fmtDate(cancelTarget.endDate)})?`
            : ''
        }
        confirmLabel="Cancel Leave"
        busy={cancelMut.isPending}
      />
    </div>
  );
}

function ApprovalsTab() {
  const qc = useQueryClient();
  const list = usePagedList<Record<string, never>>({});
  const [rejectTarget, setRejectTarget] = useState<EmployeeLeaveDto | null>(null);

  const q = useQuery({
    queryKey: ['pending-leave-approvals', list.page, list.pageSize, list.debouncedSearch],
    queryFn: () =>
      leaveApi
        .getPendingApprovals({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
        })
        .then((r) => r.data!),
  });

  const approveMut = useMutation({
    mutationFn: (id: number) => leaveApi.approve(id),
    onSuccess: () => {
      toast.success('Leave request approved');
      qc.invalidateQueries({ queryKey: ['pending-leave-approvals'] });
      qc.invalidateQueries({ queryKey: ['all-leaves'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<EmployeeLeaveDto>[] = [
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
    { key: 'type', header: 'Type', render: (r) => <Badge variant="info">{r.leaveTypeName}</Badge> },
    {
      key: 'dates',
      header: 'Period',
      render: (r) => `${fmtDate(r.startDate)} → ${fmtDate(r.endDate)} (${r.totalDays}d)`,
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
        <SearchInput
          value={list.search}
          onChange={list.setSearch}
          placeholder="Search employee or leave type…"
        />
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={q.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={q.isLoading}
            emptyTitle="No pending leave approvals"
            emptyDescription="All team leave requests have been reviewed."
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
        <RejectLeaveModal leave={rejectTarget} onClose={() => setRejectTarget(null)} />
      )}
    </div>
  );
}

function AllLeavesTab({
  canApprove,
  canManage,
}: {
  canApprove: boolean;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const { departments, leaveTypes } = useLookups();
  const list = usePagedList<{
    departmentId: string;
    leaveTypeId: string;
    status: LeaveStatus | '';
  }>({
    departmentId: '',
    leaveTypeId: '',
    status: '',
  });
  const [rejectTarget, setRejectTarget] = useState<EmployeeLeaveDto | null>(null);

  const q = useQuery({
    queryKey: ['all-leaves', list.page, list.pageSize, list.debouncedSearch, list.filters],
    queryFn: () =>
      leaveApi
        .getPaged({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          departmentId: list.filters.departmentId ? Number(list.filters.departmentId) : undefined,
          leaveTypeId: list.filters.leaveTypeId ? Number(list.filters.leaveTypeId) : undefined,
          status: list.filters.status || undefined,
        })
        .then((r) => r.data!),
  });

  const approveMut = useMutation({
    mutationFn: (id: number) => leaveApi.approve(id),
    onSuccess: () => {
      toast.success('Leave approved');
      qc.invalidateQueries({ queryKey: ['all-leaves'] });
      qc.invalidateQueries({ queryKey: ['pending-leave-approvals'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const cancelMut = useMutation({
    mutationFn: (id: number) => leaveApi.cancel(id),
    onSuccess: () => {
      toast.success('Leave cancelled');
      qc.invalidateQueries({ queryKey: ['all-leaves'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<EmployeeLeaveDto>[] = [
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
    { key: 'type', header: 'Type', render: (r) => r.leaveTypeName },
    {
      key: 'dates',
      header: 'Period',
      render: (r) => `${fmtDate(r.startDate)} → ${fmtDate(r.endDate)} (${r.totalDays}d)`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant={leaveBadge(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'approver',
      header: 'Reviewed By',
      hideBelow: 'lg',
      render: (r) => r.approvedByName || '—',
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          {r.status === 'Pending' && canApprove && (
            <>
              <button
                type="button"
                className="btn-primary"
                onClick={() => approveMut.mutate(r.id)}
                style={{ padding: '4px 9px', fontSize: 12 }}
              >
                Approve
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setRejectTarget(r)}
                style={{ padding: '4px 9px', fontSize: 12, color: '#b91c1c' }}
              >
                Reject
              </button>
            </>
          )}
          {canManage && (r.status === 'Pending' || r.status === 'Approved') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => cancelMut.mutate(r.id)}
              style={{ padding: '4px 9px', fontSize: 12 }}
            >
              Cancel
            </button>
          )}
        </div>
      ),
    },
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
            value={list.filters.leaveTypeId}
            onChange={(e) => list.setFilter('leaveTypeId', e.target.value)}
          >
            <option value="">All Leave Types</option>
            {leaveTypes.map((lt) => (
              <option key={lt.id} value={lt.id}>
                {lt.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Select
            value={list.filters.status}
            onChange={(e) => list.setFilter('status', e.target.value as LeaveStatus | '')}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </Select>
        </div>
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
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

      {rejectTarget && (
        <RejectLeaveModal leave={rejectTarget} onClose={() => setRejectTarget(null)} />
      )}
    </div>
  );
}

function GradeQuotasTab() {
  const qc = useQueryClient();
  const { grades, leaveTypes } = useLookups();
  const [gradeFilter, setGradeFilter] = useState('');
  const [editing, setEditing] = useState<GradeLeaveDto | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<GradeLeaveDto | null>(null);

  const q = useQuery({
    queryKey: ['grade-leaves', gradeFilter],
    queryFn: () =>
      leaveApi
        .getGradeLeaves(gradeFilter ? Number(gradeFilter) : undefined)
        .then((r) => r.data ?? []),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => leaveApi.deleteGradeLeave(id),
    onSuccess: () => {
      toast.success('Quota removed');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['grade-leaves'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<GradeLeaveDto>[] = [
    { key: 'grade', header: 'Grade', render: (r) => <strong>{r.gradeName}</strong> },
    {
      key: 'type',
      header: 'Leave Type',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>{r.leaveTypeName}</span>
          <Badge variant={r.isPaid ? 'success' : 'neutral'}>
            {r.isPaid ? 'Paid' : 'Unpaid'}
          </Badge>
        </div>
      ),
    },
    { key: 'quota', header: 'Annual Quota (Days)', align: 'right', render: (r) => r.annualQuota },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setEditing(r)}
            style={{ padding: '4px 10px', fontSize: 12 }}
          >
            Edit
          </button>
          <button
            type="button"
            className="ui-icon-btn ui-icon-btn-danger"
            onClick={() => setDelTarget(r)}
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <div className="ui-filter-item">
          <Select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)}>
            <option value="">All Grades</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setCreateOpen(true)}
          style={{ padding: '9px 16px', fontSize: 14, marginLeft: 'auto' }}
        >
          <Plus size={15} /> Add Quota
        </button>
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={q.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
        />
      )}

      {(createOpen || editing) && (
        <GradeQuotaModal
          existing={editing}
          grades={grades}
          leaveTypes={leaveTypes}
          onClose={() => {
            setCreateOpen(false);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title="Delete grade leave quota?"
        message={
          delTarget
            ? `Remove ${delTarget.leaveTypeName} quota for grade ${delTarget.gradeName}?`
            : ''
        }
        busy={delMut.isPending}
      />
    </div>
  );
}

function YearEndTab() {
  const qc = useQueryClient();
  const prevYear = new Date().getFullYear() - 1;
  const [fromYear, setFromYear] = useState(String(prevYear));
  const [encashOpen, setEncashOpen] = useState(false);

  const fwdList = usePagedList<Record<string, never>>({});
  const encList = usePagedList<Record<string, never>>({});

  const fwdQ = useQuery({
    queryKey: ['leave-forwards', fwdList.page, fwdList.pageSize, fwdList.debouncedSearch],
    queryFn: () =>
      leaveApi
        .getForwards({
          page: fwdList.page,
          pageSize: fwdList.pageSize,
          search: fwdList.debouncedSearch || undefined,
        })
        .then((r) => r.data!),
  });

  const encQ = useQuery({
    queryKey: ['leave-encashments', encList.page, encList.pageSize, encList.debouncedSearch],
    queryFn: () =>
      leaveApi
        .getEncashments({
          page: encList.page,
          pageSize: encList.pageSize,
          search: encList.debouncedSearch || undefined,
        })
        .then((r) => r.data!),
  });

  const runCfMut = useMutation({
    mutationFn: () => leaveApi.runCarryForward(Number(fromYear)),
    onSuccess: (res) => {
      toast.success(
        `Carried forward into ${res.data?.toYear}: ${res.data?.recordsCreated} record(s) for ${res.data?.employeesProcessed} employee(s).`
      );
      qc.invalidateQueries({ queryKey: ['leave-forwards'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const fwdCols: Column<LeaveForwardDto>[] = [
    {
      key: 'emp',
      header: 'Employee',
      render: (r) => `${r.employeeCode} · ${r.employeeName}`,
    },
    { key: 'type', header: 'Leave Type', render: (r) => r.leaveTypeName },
    { key: 'years', header: 'Cycle', render: (r) => `${r.fromYear} → ${r.toYear}` },
    { key: 'days', header: 'Carried Days', align: 'right', render: (r) => r.carriedDays },
  ];

  const encCols: Column<LeaveEncashDto>[] = [
    {
      key: 'emp',
      header: 'Employee',
      render: (r) => `${r.employeeCode} · ${r.employeeName}`,
    },
    { key: 'type', header: 'Leave Type', render: (r) => r.leaveTypeName },
    { key: 'days', header: 'Days', align: 'right', render: (r) => r.days },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => fmtMoneyExact(r.amount) },
    { key: 'date', header: 'Date', render: (r) => fmtDate(r.encashDate) },
    {
      key: 'paid',
      header: 'Payroll Status',
      render: (r) => (
        <Badge variant={r.isPaid ? 'success' : 'warning'}>{r.isPaid ? 'Paid' : 'Pending'}</Badge>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 6 }}>
          Year-End Leave Carry Forward
        </h3>
        <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)', marginBottom: 14 }}>
          Transfers unused balance for carry-forwardable leave types (capped by MaxCarryForwardDays)
          into the following year. Safe to re-run idempotently.
        </p>
        <FormGrid cols={2}>
          <Field label="From Year" required>
            <Input type="number" value={fromYear} onChange={(e) => setFromYear(e.target.value)} />
          </Field>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={runCfMut.isPending}
              onClick={() => runCfMut.mutate()}
              style={{ padding: '10px 18px', fontSize: 14 }}
            >
              <Play size={15} /> {runCfMut.isPending ? 'Running…' : `Carry Forward ${fromYear} → ${Number(fromYear) + 1}`}
            </button>
          </div>
        </FormGrid>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 16, fontWeight: 500 }}>Carry-Forward Records</h3>
        <FilterBar>
          <SearchInput
            value={fwdList.search}
            onChange={fwdList.setSearch}
            placeholder="Search employee…"
          />
        </FilterBar>
        {fwdQ.isError ? (
          <ErrorState message={apiError(fwdQ.error)} onRetry={() => fwdQ.refetch()} />
        ) : (
          <>
            <DataTable
              columns={fwdCols}
              data={fwdQ.data?.items ?? []}
              rowKey={(r) => r.id}
              loading={fwdQ.isLoading}
            />
            {fwdQ.data && (
              <Pagination
                page={fwdQ.data.page}
                pageSize={fwdQ.data.pageSize}
                totalCount={fwdQ.data.totalCount}
                totalPages={fwdQ.data.totalPages}
                onPageChange={fwdList.setPage}
                onPageSizeChange={fwdList.setPageSize}
              />
            )}
          </>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <h3 style={{ fontSize: 16, fontWeight: 500 }}>Leave Encashments</h3>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setEncashOpen(true)}
            style={{ padding: '8px 14px', fontSize: 13 }}
          >
            <Award size={14} /> New Encashment
          </button>
        </div>

        <FilterBar>
          <SearchInput
            value={encList.search}
            onChange={encList.setSearch}
            placeholder="Search employee…"
          />
        </FilterBar>
        {encQ.isError ? (
          <ErrorState message={apiError(encQ.error)} onRetry={() => encQ.refetch()} />
        ) : (
          <>
            <DataTable
              columns={encCols}
              data={encQ.data?.items ?? []}
              rowKey={(r) => r.id}
              loading={encQ.isLoading}
            />
            {encQ.data && (
              <Pagination
                page={encQ.data.page}
                pageSize={encQ.data.pageSize}
                totalCount={encQ.data.totalCount}
                totalPages={encQ.data.totalPages}
                onPageChange={encList.setPage}
                onPageSizeChange={encList.setPageSize}
              />
            )}
          </>
        )}
      </div>

      {encashOpen && <CreateEncashmentModal onClose={() => setEncashOpen(false)} />}
    </div>
  );
}

function ApplyLeaveModal({
  canSelectEmployee,
  onClose,
}: {
  canSelectEmployee: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { leaveTypes } = useLookups();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState(() => fmtDateInput(new Date()));
  const [endDate, setEndDate] = useState(() => fmtDateInput(new Date()));
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDaySession, setHalfDaySession] = useState('Morning');
  const [reason, setReason] = useState('');

  const mut = useMutation({
    mutationFn: () =>
      leaveApi.apply({
        employeeId: canSelectEmployee && employeeId ? employeeId : null,
        leaveTypeId: Number(leaveTypeId),
        startDate,
        endDate: isHalfDay ? startDate : endDate,
        isHalfDay,
        halfDaySession: isHalfDay ? halfDaySession : null,
        reason: reason || null,
      }),
    onSuccess: () => {
      toast.success('Leave request submitted');
      qc.invalidateQueries({ queryKey: ['my-leaves'] });
      qc.invalidateQueries({ queryKey: ['my-leave-balance'] });
      qc.invalidateQueries({ queryKey: ['all-leaves'] });
      qc.invalidateQueries({ queryKey: ['pending-leave-approvals'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Apply for Leave"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!leaveTypeId || !startDate || mut.isPending}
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
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Leave Type" required>
            <Select value={leaveTypeId} onChange={(e) => setLeaveTypeId(e.target.value)}>
              <option value="">Choose leave type…</option>
              {leaveTypes.map((lt) => (
                <option key={lt.id} value={lt.id}>
                  {lt.name} ({lt.isPaid ? 'Paid' : 'Unpaid'})
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Start Date" required>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              if (isHalfDay || endDate < e.target.value) setEndDate(e.target.value);
            }}
          />
        </Field>
        <Field label="End Date" required>
          <Input
            type="date"
            disabled={isHalfDay}
            value={isHalfDay ? startDate : endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </Field>
        <Field label="Duration">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, paddingTop: 6 }}>
            <input
              type="checkbox"
              checked={isHalfDay}
              onChange={(e) => {
                setIsHalfDay(e.target.checked);
                if (e.target.checked) setEndDate(startDate);
              }}
            />
            <span>Half Day (0.5 day)</span>
          </label>
        </Field>
        {isHalfDay && (
          <Field label="Session">
            <Select value={halfDaySession} onChange={(e) => setHalfDaySession(e.target.value)}>
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
            </Select>
          </Field>
        )}
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Reason">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </div>
      </FormGrid>
    </Modal>
  );
}

function RejectLeaveModal({ leave, onClose }: { leave: EmployeeLeaveDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');

  const mut = useMutation({
    mutationFn: () => leaveApi.reject(leave.id, reason),
    onSuccess: () => {
      toast.success('Leave request rejected');
      qc.invalidateQueries({ queryKey: ['pending-leave-approvals'] });
      qc.invalidateQueries({ queryKey: ['all-leaves'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Reject ${leave.employeeName}'s Leave`}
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
        <Textarea
          placeholder="Optional explanation for the employee…"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Field>
    </Modal>
  );
}

function GradeQuotaModal({
  existing,
  grades,
  leaveTypes,
  onClose,
}: {
  existing: GradeLeaveDto | null;
  grades: Array<{ id: number; name: string }>;
  leaveTypes: Array<{ id: number; name: string }>;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [gradeId, setGradeId] = useState(existing ? String(existing.gradeId) : '');
  const [leaveTypeId, setLeaveTypeId] = useState(existing ? String(existing.leaveTypeId) : '');
  const [annualQuota, setAnnualQuota] = useState(existing ? String(existing.annualQuota) : '14');

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        gradeId: Number(gradeId),
        leaveTypeId: Number(leaveTypeId),
        annualQuota: Number(annualQuota),
      };
      return existing
        ? leaveApi.updateGradeLeave(existing.id, payload)
        : leaveApi.createGradeLeave(payload);
    },
    onSuccess: () => {
      toast.success('Grade quota saved');
      qc.invalidateQueries({ queryKey: ['grade-leaves'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={existing ? 'Edit Grade Quota' : 'Add Grade Leave Quota'}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!gradeId || !leaveTypeId || mut.isPending}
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
        <Field label="Leave Type" required>
          <Select value={leaveTypeId} onChange={(e) => setLeaveTypeId(e.target.value)}>
            <option value="">Choose leave type…</option>
            {leaveTypes.map((lt) => (
              <option key={lt.id} value={lt.id}>
                {lt.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Annual Quota (Days)" required>
          <Input
            type="number"
            step="0.5"
            min={0}
            value={annualQuota}
            onChange={(e) => setAnnualQuota(e.target.value)}
          />
        </Field>
      </FormGrid>
    </Modal>
  );
}

function CreateEncashmentModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { leaveTypes } = useLookups();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [days, setDays] = useState('5');
  const [encashDate, setEncashDate] = useState(() => fmtDateInput(new Date()));

  const mut = useMutation({
    mutationFn: () =>
      leaveApi.createEncashment({
        employeeId: employeeId!,
        leaveTypeId: Number(leaveTypeId),
        days: Number(days),
        encashDate,
      }),
    onSuccess: () => {
      toast.success('Leave encashment recorded');
      qc.invalidateQueries({ queryKey: ['leave-encashments'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Encash Unused Leave"
      subtitle="Daily rate calculated automatically as BasicSalary / Payroll.DaysBasis"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!employeeId || !leaveTypeId || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Create Encashment'}
          </button>
        </>
      }
    >
      <FormGrid cols={2}>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Employee" required>
            <EmployeePicker value={employeeId} onChange={setEmployeeId} />
          </Field>
        </div>
        <Field label="Leave Type" required>
          <Select value={leaveTypeId} onChange={(e) => setLeaveTypeId(e.target.value)}>
            <option value="">Choose…</option>
            {leaveTypes.map((lt) => (
              <option key={lt.id} value={lt.id}>
                {lt.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Days" required>
          <Input
            type="number"
            step="0.5"
            min={0.5}
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </Field>
        <Field label="Encashment Date">
          <Input type="date" value={encashDate} onChange={(e) => setEncashDate(e.target.value)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
