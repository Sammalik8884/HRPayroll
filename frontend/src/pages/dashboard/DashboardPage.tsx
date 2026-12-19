import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Landmark,
  LogIn,
  LogOut,
  Plus,
  Receipt,
  Shield,
  Umbrella,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import {
  PageHeader,
  StatCards,
  Badge,
  EmptyState,
  ErrorState,
  Skeleton,
  Spinner,
  Tabs,
  type BadgeVariant,
  type StatCardItem,
} from '@/components/ui';
import { BarChart, HorizontalBarChart, StackedBarChart } from '@/components/ui/Charts';
import {
  AttendanceCalendarView,
  attendanceBadgeVariant,
} from '@/components/attendance/AttendanceCalendarView';
import { usePermission } from '@/hooks/usePermission';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/store/toastStore';
import { dashboardApi } from '@/services/dashboardApi';
import { leaveApi, type LeaveStatus } from '@/services/leaveApi';
import { companyApi } from '@/services/companyApi';
import { payrollApi } from '@/services/payrollApi';
import { employeeApi } from '@/services/employeeApi';
import { attendanceApi, fmtTimeShort } from '@/services/attendanceApi';
import { loanAdvanceApi, type LoanStatus } from '@/services/loanAdvanceApi';
import { apiError, fmtDate, fmtDateInput, fmtMoney, monthName } from '@/utils/format';

const LEAVE_BADGE: Record<LeaveStatus, BadgeVariant> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'error',
  Cancelled: 'neutral',
};

const LOAN_BADGE: Record<LoanStatus, BadgeVariant> = {
  Active: 'info',
  Closed: 'success',
  EarlyClosed: 'neutral',
};

function AdminDashboard() {
  const navigate = useNavigate();
  const roles = useAuthStore((s) => s.roles);
  const canManageCompanies = usePermission('MasterData.Manage');
  const canApproveLeave = usePermission('Leave.Approve');
  const canApproveAdvance = usePermission('Advances.Approve');
  const canViewLoans = usePermission('Loans.View');
  const canViewPayroll = usePermission('Payroll.View');

  const companiesQ = useQuery({
    queryKey: ['companies'],
    queryFn: () => companyApi.getAll().then((r) => r.data ?? []),
    enabled: canManageCompanies,
    retry: false,
  });

  const summaryQ = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => dashboardApi.getSummary().then((r) => r.data!),
  });

  const trendsQ = useQuery({
    queryKey: ['dashboard-trends'],
    queryFn: () => dashboardApi.getTrends().then((r) => r.data!),
  });

  const pendingLeavesQ = useQuery({
    queryKey: ['dashboard-pending-leaves'],
    queryFn: () => leaveApi.getPendingApprovals({ page: 1, pageSize: 4 }).then((r) => r.data!),
    enabled: canApproveLeave,
    retry: false,
  });

  const pendingAdvancesQ = useQuery({
    queryKey: ['dashboard-pending-advances'],
    queryFn: () =>
      loanAdvanceApi.getPendingAdvanceApprovals({ page: 1, pageSize: 4 }).then((r) => r.data!),
    enabled: canApproveAdvance,
    retry: false,
  });

  const s = summaryQ.data;
  const t = trendsQ.data;
  const pendingLeaves = pendingLeavesQ.data?.items ?? [];
  const pendingAdvances = pendingAdvancesQ.data?.items ?? [];
  const totalTeamApprovals =
    (pendingLeavesQ.data?.totalCount ?? 0) + (pendingAdvancesQ.data?.totalCount ?? 0);
  const isManagerRole = roles.includes('Manager');

  const statItems: StatCardItem[] = s
    ? [
        {
          key: 'active',
          label: 'Active Employees',
          value: s.activeEmployees,
          sub: `${s.newHiresThisMonth} hired this month`,
          onClick: () => navigate('/employees'),
        },
        {
          key: 'present',
          label: 'Present Today',
          value: s.presentToday,
          sub: `${s.lateToday} late · ${s.onLeaveToday} on leave`,
          onClick: () => navigate('/attendance'),
        },
        {
          key: 'leaves',
          label: 'Pending Leaves',
          value: s.pendingLeaves,
          sub: 'Awaiting approval',
          onClick: () => navigate('/leaves'),
        },
        {
          key: 'advances',
          label: 'Pending Advances',
          value: s.pendingAdvances,
          sub: 'Awaiting review',
          onClick: () => navigate('/advances'),
        },
        ...(canViewLoans
          ? [
              {
                key: 'loans',
                label: 'Loans Outstanding',
                value: fmtMoney(s.loansOutstanding),
                sub: 'Remaining principal',
                onClick: () => navigate('/loans'),
              },
            ]
          : []),
        ...(canViewPayroll
          ? [
              {
                key: 'payroll',
                label: 'Last Payroll Net',
                value: s.lastPayrollNet != null ? fmtMoney(s.lastPayrollNet) : '—',
                sub:
                  s.lastPayrollMonth && s.lastPayrollYear
                    ? monthName(s.lastPayrollMonth, s.lastPayrollYear)
                    : 'No finalized run yet',
                onClick: () => navigate('/payroll'),
              },
            ]
          : []),
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Manager / Approver Team Action Queue */}
      {(canApproveLeave || canApproveAdvance) && (totalTeamApprovals > 0 || isManagerRole) && (
        <div
          className="card"
          style={{
            padding: 18,
            borderLeft: '4px solid var(--color-honey)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={18} style={{ color: 'var(--color-ink)' }} />
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>Team Approvals Queue</h3>
              <Badge variant={totalTeamApprovals > 0 ? 'warning' : 'success'}>
                {totalTeamApprovals} pending
              </Badge>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {canApproveLeave && (
                <Link to="/leaves" className="btn-primary" style={{ padding: '7px 13px', fontSize: 13 }}>
                  Review Leaves ({pendingLeavesQ.data?.totalCount ?? 0}) <ArrowRight size={13} />
                </Link>
              )}
              {canApproveAdvance && (
                <Link to="/advances" className="btn-ghost" style={{ padding: '7px 13px', fontSize: 13 }}>
                  Review Advances ({pendingAdvancesQ.data?.totalCount ?? 0}) <ArrowRight size={13} />
                </Link>
              )}
            </div>
          </div>

          {totalTeamApprovals === 0 ? (
            <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)' }}>
              All direct and indirect report requests are caught up — no pending approvals right now.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
                gap: 10,
              }}
            >
              {pendingLeaves.slice(0, 3).map((lv) => (
                <div
                  key={`lv-${lv.id}`}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'var(--color-linen)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{lv.employeeName}</div>
                    <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)' }}>
                      {lv.leaveTypeName} · {fmtDate(lv.startDate)} ({lv.totalDays}d)
                    </div>
                  </div>
                  <Badge variant="warning">Leave</Badge>
                </div>
              ))}
              {pendingAdvances.slice(0, 3).map((adv) => (
                <div
                  key={`adv-${adv.id}`}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'var(--color-linen)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{adv.employeeName}</div>
                    <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)' }}>
                      Advance · {fmtMoney(adv.amount)}
                    </div>
                  </div>
                  <Badge variant="info">Advance</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {summaryQ.isLoading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(190px, 100%), 1fr))',
            gap: 12,
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} height={92} />
          ))}
        </div>
      ) : summaryQ.isError ? (
        <ErrorState
          message={apiError(summaryQ.error, 'Failed to load dashboard summary')}
          onRetry={() => summaryQ.refetch()}
        />
      ) : (
        <StatCards items={statItems} />
      )}

      {trendsQ.isLoading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
            gap: 16,
          }}
        >
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} height={240} />
          ))}
        </div>
      ) : trendsQ.isError ? (
        <ErrorState
          message={apiError(trendsQ.error, 'Failed to load trend charts')}
          onRetry={() => trendsQ.refetch()}
        />
      ) : t ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
            gap: 16,
          }}
        >
          <BarChart
            title="Payroll Net Trend"
            emptyText="Finalize payroll runs to see monthly totals."
            items={t.payrollRuns.map((r) => ({
              key: `${r.year}-${r.month}`,
              label: r.label,
              value: r.totalNet,
              formatted: fmtMoney(r.totalNet),
            }))}
          />
          <HorizontalBarChart
            title="Department Headcount"
            items={t.departmentHeadcount.map((d) => ({
              key: d.departmentName,
              label: d.departmentName,
              value: d.count,
            }))}
          />
          <StackedBarChart
            title="Attendance (Last 7 Days)"
            items={t.attendanceLast7Days.map((a) => ({
              key: a.date,
              label: a.label,
              segments: [
                { key: 'present', label: 'Present', value: a.present, color: '#16a34a' },
                { key: 'leave', label: 'Leave', value: a.leave, color: '#d97706' },
                { key: 'absent', label: 'Absent', value: a.absent, color: '#dc2626' },
              ],
            }))}
          />
        </div>
      ) : null}

      {/* Companies overview */}
      {canManageCompanies && (
        <div className="card" style={{ padding: 18 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 12,
            }}
          >
            <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>Companies Using Platform</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/admin?action=create" className="btn-primary" style={{ padding: '7px 13px', fontSize: 13 }}>
                <Plus size={14} /> Add Company
              </Link>
              <Link to="/admin" className="btn-ghost" style={{ padding: '7px 13px', fontSize: 13 }}>
                Manage All Companies <ArrowRight size={14} />
              </Link>
            </div>
          </div>
          {companiesQ.isLoading ? (
            <Skeleton height={60} />
          ) : (companiesQ.data ?? []).length === 0 ? (
            <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)' }}>No companies registered yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {(companiesQ.data ?? []).slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 0',
                    borderBottom: '1px solid rgba(18,23,24,0.06)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <Building2 size={16} style={{ flexShrink: 0, color: 'rgba(18,23,24,0.5)' }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
                        {c.departmentCount ?? 0} depts · {c.employeeCount ?? 0} employees
                      </div>
                    </div>
                  </div>
                  <Badge variant={c.isActive ? 'success' : 'neutral'}>
                    {c.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Links */}
      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 12 }}>Quick Links</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link to="/employees" className="btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }}>
            <Users size={15} /> Employees
          </Link>
          <Link to="/attendance" className="btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }}>
            <Clock size={15} /> Attendance
          </Link>
          <Link to="/leaves" className="btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }}>
            <Umbrella size={15} /> Leave Requests
          </Link>
          {canViewPayroll && (
            <Link to="/payroll" className="btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }}>
              <Wallet size={15} /> Payroll Runs
            </Link>
          )}
          <Link to="/reports" className="btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }}>
            <FileSpreadsheet size={15} /> Reports
          </Link>
        </div>
      </div>
    </div>
  );
}

function MyDashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const now = new Date();
  const year = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const todayIso = fmtDateInput(now);

  const [calYear, setCalYear] = useState(year);
  const [calMonth, setCalMonth] = useState(currentMonth);

  const meQ = useQuery({
    queryKey: ['my-employee-profile'],
    queryFn: () => employeeApi.getMe().then((r) => r.data ?? null),
    retry: false,
  });

  const todayCalQ = useQuery({
    queryKey: ['my-attendance-calendar', year, currentMonth],
    queryFn: () => attendanceApi.getMyCalendar(year, currentMonth).then((r) => r.data ?? []),
    enabled: Boolean(meQ.data),
    retry: false,
  });

  const balanceQ = useQuery({
    queryKey: ['my-leave-balance', year],
    queryFn: () => leaveApi.getMyBalance(year).then((r) => r.data!),
    enabled: Boolean(meQ.data),
    retry: false,
  });

  const myLeavesQ = useQuery({
    queryKey: ['my-recent-leaves'],
    queryFn: () => leaveApi.getMy({ page: 1, pageSize: 5 }).then((r) => r.data!),
    retry: false,
  });

  const myLoansQ = useQuery({
    queryKey: ['my-loans-dash'],
    queryFn: () => loanAdvanceApi.getMyLoans().then((r) => r.data ?? []),
    retry: false,
  });

  const payslipsQ = useQuery({
    queryKey: ['my-payslips-dash', year],
    queryFn: () => payrollApi.getMyPayslips(year).then((r) => r.data ?? []),
    retry: false,
  });

  const punchMut = useMutation({
    mutationFn: () => attendanceApi.myPunch(),
    onSuccess: (res) => {
      toast.success(res.message || 'Attendance punch saved');
      qc.invalidateQueries({ queryKey: ['my-attendance-calendar'] });
      qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: (err) => toast.error(apiError(err, 'Could not record attendance punch')),
  });

  const me = meQ.data;
  const balances = balanceQ.data?.balances ?? [];
  const recentLeaves = myLeavesQ.data?.items ?? [];
  const myLoans = myLoansQ.data ?? [];
  const activeLoans = myLoans.filter((l) => l.status === 'Active');
  const activeLoanBalance = activeLoans.reduce((acc, l) => acc + l.remainingBalance, 0);
  const latestPayslips = (payslipsQ.data ?? []).slice(0, 3);
  const todayEntry = (todayCalQ.data ?? []).find((d) => d.date.slice(0, 10) === todayIso);

  const totalPaidLeaveLeft = balances
    .filter((b) => b.isPaid)
    .reduce((acc, b) => acc + b.remaining, 0);

  const todayStatusLabel =
    todayEntry?.status ??
    (todayEntry?.isHoliday
      ? 'Holiday'
      : todayEntry?.isWeekend
        ? 'Week Off'
        : todayEntry?.timeIn
          ? 'Checked In'
          : 'Not Checked In');

  const selfStats: StatCardItem[] = [
    {
      key: 'today-att',
      label: "Today's Attendance",
      value: todayStatusLabel,
      sub:
        todayEntry?.timeIn || todayEntry?.timeOut
          ? `${fmtTimeShort(todayEntry.timeIn)} – ${fmtTimeShort(todayEntry.timeOut)}`
          : fmtDate(todayIso),
    },
    {
      key: 'leave-left',
      label: 'Paid Leave Remaining',
      value: `${totalPaidLeaveLeft} days`,
      sub: balances.length > 0 ? `${balances.length} leave categories` : 'View entitlements',
      onClick: () => navigate('/leaves'),
    },
    {
      key: 'loan-bal',
      label: 'Active Loan Balance',
      value: fmtMoney(activeLoanBalance),
      sub:
        activeLoans.length > 0
          ? `${activeLoans.reduce((a, l) => a + l.remainingInstallments, 0)} installment(s) left`
          : 'No active loans',
    },
    {
      key: 'latest-pay',
      label: 'Latest Net Payslip',
      value: latestPayslips[0] ? fmtMoney(latestPayslips[0].netSalary) : '—',
      sub: latestPayslips[0]
        ? monthName(latestPayslips[0].month, latestPayslips[0].year)
        : 'No finalized payslip yet',
      onClick: () => navigate('/my/payslips'),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Employee Profile + Daily Self Check-In / Check-Out Card */}
      {meQ.isLoading ? (
        <Skeleton height={116} />
      ) : me ? (
        <div
          className="card"
          style={{
            padding: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: 'var(--color-honey)',
                color: 'var(--color-ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 20,
                flexShrink: 0,
              }}
            >
              {me.fullName.charAt(0).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 17, fontWeight: 600, color: 'var(--color-ink)' }}>
                  {me.fullName}
                </span>
                <Badge variant="neutral">{me.employeeCode}</Badge>
                <Badge variant="info">{me.gradeName}</Badge>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flexWrap: 'wrap',
                  fontSize: 13,
                  color: 'rgba(18,23,24,0.68)',
                  marginTop: 4,
                }}
              >
                <Briefcase size={13} />
                <span>
                  {me.designationName} · {me.departmentName}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.52)', marginTop: 3 }}>
                Shift: <strong>{me.shiftName || 'Standard Shift'}</strong>
                {me.reportingManagerName ? (
                  <>
                    {' '}
                    · Reports to <strong>{me.reportingManagerName}</strong>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* Daily Punch Box */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              flexWrap: 'wrap',
              padding: '12px 16px',
              borderRadius: 'var(--radius-xl)',
              background: 'var(--color-linen)',
              border: '1px solid rgba(18,23,24,0.08)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'rgba(18,23,24,0.65)',
                }}
              >
                <Clock size={13} /> Today ({fmtDate(todayIso)})
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <Badge variant={attendanceBadgeVariant(todayEntry?.status)}>
                  {todayStatusLabel}
                </Badge>
                <span style={{ fontSize: 12, color: 'rgba(18,23,24,0.65)' }}>
                  In: <strong>{fmtTimeShort(todayEntry?.timeIn)}</strong> · Out:{' '}
                  <strong>{fmtTimeShort(todayEntry?.timeOut)}</strong>
                </span>
              </div>
            </div>

            {!todayEntry?.timeIn ? (
              <button
                type="button"
                className="btn-primary"
                disabled={punchMut.isPending}
                onClick={() => punchMut.mutate()}
                style={{ padding: '9px 16px', fontSize: 13 }}
              >
                <LogIn size={15} /> {punchMut.isPending ? 'Checking in…' : 'Check In Now'}
              </button>
            ) : !todayEntry?.timeOut ? (
              <button
                type="button"
                className="btn-primary"
                disabled={punchMut.isPending}
                onClick={() => punchMut.mutate()}
                style={{ padding: '9px 16px', fontSize: 13 }}
              >
                <LogOut size={15} /> {punchMut.isPending ? 'Checking out…' : 'Check Out Now'}
              </button>
            ) : (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#15803d',
                }}
              >
                <CheckCircle2 size={16} /> Shift Completed ({todayEntry.workHours ?? 0}h)
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          className="card"
          style={{
            padding: 18,
            background: 'var(--color-linen)',
            fontSize: 13,
            color: 'rgba(18,23,24,0.75)',
          }}
        >
          <strong>Account Not Linked to an Employee Record:</strong> Ask HR or an Administrator to
          link your login under <strong>Users → Link Employee</strong> to enable daily attendance
          check-in, leave quotas, loan tracking, and monthly payslips.
        </div>
      )}

      {/* Personal KPI Cards */}
      <StatCards items={selfStats} />

      {/* Quick Self-Service Actions */}
      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 12 }}>Self-Service Actions</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link to="/leaves" className="btn-primary" style={{ padding: '9px 15px', fontSize: 13 }}>
            <Plus size={15} /> Apply for Leave
          </Link>
          <Link to="/advances" className="btn-ghost" style={{ padding: '9px 15px', fontSize: 13 }}>
            <Wallet size={15} /> Request Salary Advance
          </Link>
          <Link to="/my/payslips" className="btn-ghost" style={{ padding: '9px 15px', fontSize: 13 }}>
            <Receipt size={15} /> View & Download Payslips
          </Link>
        </div>
      </div>

      {/* Leave Balances */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>My Leave Balances ({year})</h3>
        {balanceQ.isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
            <Spinner size={20} />
          </div>
        ) : !me || balanceQ.isError || balances.length === 0 ? (
          <EmptyState
            icon={<Calendar size={22} />}
            title={!me ? 'Employee profile not linked' : 'No leave quotas configured'}
            description={
              !me
                ? 'Once HR links your user account to an employee profile, your annual, casual, and sick leave entitlements appear here.'
                : 'No leave entitlements were found for your grade this year.'
            }
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 12,
            }}
          >
            {balances.map((b) => (
              <div key={b.leaveTypeId} className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(18,23,24,0.7)' }}>
                  {b.leaveTypeName}
                </div>
                <div style={{ fontSize: 26, fontWeight: 600, margin: '6px 0', color: 'var(--color-ink)' }}>
                  {b.remaining}{' '}
                  <span style={{ fontSize: 13, fontWeight: 400, color: 'rgba(18,23,24,0.55)' }}>
                    left
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
                  Entitled {b.totalEntitled} · Used {b.used} · Pending {b.pending}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Monthly Attendance Calendar */}
      {me && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>My Monthly Attendance Calendar</h3>
          <AttendanceCalendarView
            selfService
            year={calYear}
            month={calMonth}
            onMonthChange={(y, m) => {
              setCalYear(y);
              setCalMonth(m);
            }}
          />
        </div>
      )}

      {/* 3-Column Summary: Leaves, Loans, Payslips */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
          gap: 16,
        }}
      >
        {/* Recent Leaves */}
        <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Umbrella size={15} />
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>Recent Leave Requests</h3>
            </div>
            <Link to="/leaves" style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={13} />
            </Link>
          </div>
          {myLeavesQ.isLoading ? (
            <Skeleton height={80} />
          ) : myLeavesQ.isError || recentLeaves.length === 0 ? (
            <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', padding: '12px 0' }}>
              No recent leave requests.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentLeaves.map((l) => (
                <div
                  key={l.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 0',
                    borderBottom: '1px solid rgba(18,23,24,0.06)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{l.leaveTypeName}</div>
                    <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
                      {fmtDate(l.startDate)} – {fmtDate(l.endDate)} ({l.totalDays}d)
                    </div>
                  </div>
                  <Badge variant={LEAVE_BADGE[l.status]}>{l.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Loans & Installments */}
        <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Landmark size={15} />
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>My Loans & Installments</h3>
            </div>
          </div>
          {myLoansQ.isLoading ? (
            <Skeleton height={80} />
          ) : myLoansQ.isError || myLoans.length === 0 ? (
            <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', padding: '12px 0' }}>
              No employee loans issued on your profile.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {myLoans.slice(0, 3).map((loan) => (
                <div
                  key={loan.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 0',
                    borderBottom: '1px solid rgba(18,23,24,0.06)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>
                      {fmtMoney(loan.remainingBalance)}{' '}
                      <span style={{ fontWeight: 400, color: 'rgba(18,23,24,0.55)' }}>
                        of {fmtMoney(loan.loanAmount)}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
                      {fmtMoney(loan.installmentAmount)}/mo · {loan.remainingInstallments} of{' '}
                      {loan.totalInstallments} left
                    </div>
                  </div>
                  <Badge variant={LOAN_BADGE[loan.status]}>{loan.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Payslips */}
        <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Receipt size={15} />
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>Latest Payslips</h3>
            </div>
            <Link
              to="/my/payslips"
              style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              All payslips <ArrowRight size={13} />
            </Link>
          </div>
          {payslipsQ.isLoading ? (
            <Skeleton height={80} />
          ) : payslipsQ.isError || latestPayslips.length === 0 ? (
            <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', padding: '12px 0' }}>
              No finalized payslips available for {year}.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {latestPayslips.map((p) => (
                <div
                  key={p.detailId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 0',
                    borderBottom: '1px solid rgba(18,23,24,0.06)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{monthName(p.month, p.year)}</div>
                    <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
                      Gross {fmtMoney(p.grossSalary)} · {p.presentDays}d present
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{fmtMoney(p.netSalary)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const roles = useAuthStore((s) => s.roles);
  const canViewAdmin = usePermission('Employees.View');
  const canManageCompanies = usePermission('MasterData.Manage');
  const [workspaceTab, setWorkspaceTab] = useState<'overview' | 'self'>('overview');

  return (
    <div className="ui-page">
      <PageHeader
        title={canViewAdmin ? 'Dashboard' : 'My Workspace'}
        subtitle={user?.fullName ? `Welcome back, ${user.fullName}` : 'HR & Payroll Overview'}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {roles.map((r) => (
              <Badge key={r} variant="info">
                {r}
              </Badge>
            ))}
            {canManageCompanies && (
              <Link to="/admin" className="btn-primary" style={{ padding: '9px 15px', fontSize: 13 }}>
                <Shield size={15} /> Admin Dashboard
              </Link>
            )}
          </div>
        }
      />

      {canViewAdmin ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Tabs
            active={workspaceTab}
            onChange={(k) => setWorkspaceTab(k as 'overview' | 'self')}
            tabs={[
              { key: 'overview', label: 'Organization Overview', icon: <Users size={15} /> },
              { key: 'self', label: 'My Self-Service', icon: <User size={15} /> },
            ]}
          />
          {workspaceTab === 'overview' ? <AdminDashboard /> : <MyDashboard />}
        </div>
      ) : (
        <MyDashboard />
      )}
    </div>
  );
}
