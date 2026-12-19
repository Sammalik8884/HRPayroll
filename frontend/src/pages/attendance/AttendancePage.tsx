import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart2,
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  List,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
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
  RequirePerm,
  SearchInput,
  Select,
  Skeleton,
  StatCards,
  Tabs,
  Textarea,
  type Column,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import {
  AttendanceCalendarView,
  attendanceBadgeVariant,
} from '@/components/attendance/AttendanceCalendarView';
import { useLookups } from '@/hooks/useLookups';
import { usePagedList } from '@/hooks/usePagedList';
import { usePermission } from '@/hooks/usePermission';
import {
  attendanceApi,
  fmtTimeShort,
  type AttendanceDto,
  type AttendanceStatus,
  type BiometricUploadResultDto,
  type MonthlyAttendanceSummaryDto,
} from '@/services/attendanceApi';
import { employeeApi, type EmployeeListDto } from '@/services/employeeApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput, monthName } from '@/utils/format';

const ALL_STATUSES: AttendanceStatus[] = [
  'Present',
  'Late',
  'HalfDay',
  'Absent',
  'Leave',
  'Holiday',
  'WeekOff',
];

export default function AttendancePage() {
  return (
    <RequirePerm perm="Attendance.View">
      <AttendanceContent />
    </RequirePerm>
  );
}

function AttendanceContent() {
  const canManage = usePermission('Attendance.Manage');
  const [tab, setTab] = useState('daily');
  const [markOpen, setMarkOpen] = useState(false);

  return (
    <div className="ui-page">
      <PageHeader
        title="Attendance"
        subtitle="Daily marking, biometric punch uploads, calendars & monthly summaries"
        actions={
          <>
            {canManage && (
              <>
                <Link
                  to="/attendance/setup"
                  className="btn-ghost"
                  style={{ padding: '9px 14px', fontSize: 14, textDecoration: 'none' }}
                >
                  <Settings size={15} /> Setup
                </Link>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setMarkOpen(true)}
                  style={{ padding: '9px 16px', fontSize: 14 }}
                >
                  <Plus size={15} /> Mark Single
                </button>
              </>
            )}
          </>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'daily', label: 'Daily', icon: <CheckCircle2 size={15} /> },
          { key: 'records', label: 'Records', icon: <List size={15} /> },
          { key: 'calendar', label: 'Calendar', icon: <Calendar size={15} /> },
          ...(canManage ? [{ key: 'upload', label: 'Upload', icon: <Upload size={15} /> }] : []),
          { key: 'summary', label: 'Monthly Summary', icon: <BarChart2 size={15} /> },
        ]}
      />

      {tab === 'daily' && <DailyTab canManage={canManage} />}
      {tab === 'records' && <RecordsTab canManage={canManage} />}
      {tab === 'calendar' && <CalendarTab />}
      {tab === 'upload' && canManage && <UploadTab />}
      {tab === 'summary' && <MonthlySummaryTab />}

      {markOpen && <MarkSingleModal onClose={() => setMarkOpen(false)} />}
    </div>
  );
}

interface DailyRowState {
  timeIn: string;
  timeOut: string;
  status: AttendanceStatus | '';
  remarks: string;
  dirty: boolean;
}

function DailyTab({ canManage }: { canManage: boolean }) {
  const qc = useQueryClient();
  const { departments } = useLookups();
  const [date, setDate] = useState(() => fmtDateInput(new Date()));
  const [departmentId, setDepartmentId] = useState<string>('');
  const [rowsState, setRowsState] = useState<Record<number, DailyRowState>>({});

  const summaryQ = useQuery({
    queryKey: ['attendance-daily-summary', date, departmentId],
    queryFn: () =>
      attendanceApi
        .getDailySummary(date, departmentId ? Number(departmentId) : undefined)
        .then((r) => r.data!),
  });

  const empsQ = useQuery({
    queryKey: ['attendance-daily-emps', departmentId],
    queryFn: () =>
      employeeApi
        .getPaged({
          page: 1,
          pageSize: 100,
          isActive: true,
          departmentId: departmentId ? Number(departmentId) : undefined,
        })
        .then((r) => r.data?.items ?? []),
  });

  const existingQ = useQuery({
    queryKey: ['attendance-daily-existing', date, departmentId],
    queryFn: () =>
      attendanceApi
        .getPaged({
          page: 1,
          pageSize: 100,
          fromDate: date,
          toDate: date,
          departmentId: departmentId ? Number(departmentId) : undefined,
        })
        .then((r) => r.data?.items ?? []),
  });

  useEffect(() => {
    const map: Record<number, DailyRowState> = {};
    for (const att of existingQ.data ?? []) {
      map[att.employeeId] = {
        timeIn: att.timeIn ? att.timeIn.slice(0, 5) : '',
        timeOut: att.timeOut ? att.timeOut.slice(0, 5) : '',
        status: att.status,
        remarks: att.remarks ?? '',
        dirty: false,
      };
    }
    setRowsState(map);
  }, [existingQ.data, date, departmentId]);

  const updateRow = (empId: number, patch: Partial<DailyRowState>) => {
    setRowsState((prev) => {
      const cur = prev[empId] ?? { timeIn: '', timeOut: '', status: '', remarks: '', dirty: false };
      return { ...prev, [empId]: { ...cur, ...patch, dirty: true } };
    });
  };

  const bulkMut = useMutation({
    mutationFn: () => {
      const items = (empsQ.data ?? [])
        .filter((e) => {
          const st = rowsState[e.id];
          return st && (st.dirty || st.timeIn || st.timeOut || st.status);
        })
        .map((e) => {
          const st = rowsState[e.id]!;
          return {
            employeeId: e.id,
            timeIn: st.timeIn || null,
            timeOut: st.timeOut || null,
            status: st.status || null,
            remarks: st.remarks || null,
          };
        });
      return attendanceApi.bulkMark({ attendanceDate: date, items });
    },
    onSuccess: (res) => {
      toast.success(
        `Saved ${res.data?.processedCount ?? 0} record(s) (${res.data?.createdCount ?? 0} created, ${res.data?.updatedCount ?? 0} updated)`
      );
      qc.invalidateQueries({ queryKey: ['attendance-daily-summary'] });
      qc.invalidateQueries({ queryKey: ['attendance-daily-existing'] });
      qc.invalidateQueries({ queryKey: ['attendance-records'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const fillUnmarked = () => {
    setRowsState((prev) => {
      const next = { ...prev };
      for (const emp of empsQ.data ?? []) {
        const cur = next[emp.id];
        if (!cur || (!cur.status && !cur.timeIn && !cur.timeOut)) {
          next[emp.id] = {
            timeIn: '09:00',
            timeOut: '17:00',
            status: '',
            remarks: cur?.remarks ?? '',
            dirty: true,
          };
        }
      }
      return next;
    });
  };

  const s = summaryQ.data;
  const employees: EmployeeListDto[] = empsQ.data ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <StatCards
        items={[
          { key: 'total', label: 'Active Staff', value: s?.totalActiveEmployees ?? 0 },
          { key: 'present', label: 'Present', value: s?.presentCount ?? 0 },
          { key: 'late', label: 'Late', value: s?.lateCount ?? 0 },
          { key: 'absent', label: 'Absent', value: s?.absentCount ?? 0 },
          { key: 'leave', label: 'Leave', value: s?.leaveCount ?? 0 },
          { key: 'unmarked', label: 'Unmarked', value: s?.unmarkedCount ?? 0 },
        ]}
      />

      <FilterBar>
        <div className="ui-filter-item">
          <Input
            type="date"
            aria-label="Attendance date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="ui-filter-item">
          <Select
            aria-label="Department filter"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
        {canManage && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 'auto' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={fillUnmarked}
              disabled={employees.length === 0}
              style={{ padding: '8px 14px', fontSize: 13 }}
            >
              <Clock size={14} /> Pre-fill Unmarked 09:00–17:00
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => bulkMut.mutate()}
              disabled={bulkMut.isPending || employees.length === 0}
              style={{ padding: '8px 16px', fontSize: 14 }}
            >
              <Save size={15} /> {bulkMut.isPending ? 'Saving…' : 'Save Bulk Attendance'}
            </button>
          </div>
        )}
      </FilterBar>

      {empsQ.isLoading || existingQ.isLoading ? (
        <Skeleton height={220} />
      ) : empsQ.isError ? (
        <ErrorState message={apiError(empsQ.error)} onRetry={() => empsQ.refetch()} />
      ) : employees.length === 0 ? (
        <EmptyState title="No active employees" description="No active employees match the selected department." />
      ) : (
        <>
          <div className="ui-table-card">
            <div className="ui-table-scroll">
              <table className="ui-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Time In</th>
                    <th>Time Out</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => {
                    const row = rowsState[emp.id] ?? {
                      timeIn: '',
                      timeOut: '',
                      status: '',
                      remarks: '',
                      dirty: false,
                    };
                    return (
                      <tr key={emp.id}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{emp.fullName}</div>
                          <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
                            {emp.employeeCode}
                          </div>
                        </td>
                        <td>{emp.departmentName}</td>
                        <td>
                          <Input
                            type="time"
                            disabled={!canManage}
                            value={row.timeIn}
                            onChange={(e) => updateRow(emp.id, { timeIn: e.target.value })}
                            style={{ minHeight: 36, fontSize: 13 }}
                          />
                        </td>
                        <td>
                          <Input
                            type="time"
                            disabled={!canManage}
                            value={row.timeOut}
                            onChange={(e) => updateRow(emp.id, { timeOut: e.target.value })}
                            style={{ minHeight: 36, fontSize: 13 }}
                          />
                        </td>
                        <td>
                          <Select
                            disabled={!canManage}
                            value={row.status}
                            onChange={(e) =>
                              updateRow(emp.id, { status: e.target.value as AttendanceStatus | '' })
                            }
                            style={{ minHeight: 36, fontSize: 13 }}
                          >
                            <option value="">Auto (from time)</option>
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td>
                          <Input
                            type="text"
                            disabled={!canManage}
                            placeholder="Optional note"
                            value={row.remarks}
                            onChange={(e) => updateRow(emp.id, { remarks: e.target.value })}
                            style={{ minHeight: 36, fontSize: 13 }}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="ui-mobile-cards">
            {employees.map((emp) => {
              const row = rowsState[emp.id] ?? {
                timeIn: '',
                timeOut: '',
                status: '',
                remarks: '',
                dirty: false,
              };
              return (
                <div key={emp.id} className="ui-mobile-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{emp.fullName}</div>
                      <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
                        {emp.employeeCode} · {emp.departmentName}
                      </div>
                    </div>
                    {row.status && <Badge variant={attendanceBadgeVariant(row.status)}>{row.status}</Badge>}
                  </div>
                  <FormGrid cols={2}>
                    <Field label="Time In">
                      <Input
                        type="time"
                        disabled={!canManage}
                        value={row.timeIn}
                        onChange={(e) => updateRow(emp.id, { timeIn: e.target.value })}
                      />
                    </Field>
                    <Field label="Time Out">
                      <Input
                        type="time"
                        disabled={!canManage}
                        value={row.timeOut}
                        onChange={(e) => updateRow(emp.id, { timeOut: e.target.value })}
                      />
                    </Field>
                    <Field label="Status">
                      <Select
                        disabled={!canManage}
                        value={row.status}
                        onChange={(e) =>
                          updateRow(emp.id, { status: e.target.value as AttendanceStatus | '' })
                        }
                      >
                        <option value="">Auto</option>
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Remarks">
                      <Input
                        type="text"
                        disabled={!canManage}
                        value={row.remarks}
                        onChange={(e) => updateRow(emp.id, { remarks: e.target.value })}
                      />
                    </Field>
                  </FormGrid>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function RecordsTab({ canManage }: { canManage: boolean }) {
  const qc = useQueryClient();
  const { departments } = useLookups();
  const list = usePagedList<{
    departmentId: string;
    status: AttendanceStatus | '';
    fromDate: string;
    toDate: string;
  }>({
    departmentId: '',
    status: '',
    fromDate: '',
    toDate: '',
  });

  const [editTarget, setEditTarget] = useState<AttendanceDto | null>(null);
  const [delTarget, setDelTarget] = useState<AttendanceDto | null>(null);

  const q = useQuery({
    queryKey: [
      'attendance-records',
      list.page,
      list.pageSize,
      list.debouncedSearch,
      list.filters,
    ],
    queryFn: () =>
      attendanceApi
        .getPaged({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          departmentId: list.filters.departmentId ? Number(list.filters.departmentId) : undefined,
          status: list.filters.status || undefined,
          fromDate: list.filters.fromDate || undefined,
          toDate: list.filters.toDate || undefined,
        })
        .then((r) => r.data!),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => attendanceApi.remove(id),
    onSuccess: () => {
      toast.success('Attendance record deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['attendance-records'] });
      qc.invalidateQueries({ queryKey: ['attendance-daily-summary'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<AttendanceDto>[] = [
    { key: 'date', header: 'Date', render: (r) => fmtDate(r.attendanceDate) },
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
    { key: 'shift', header: 'Shift', hideBelow: 'lg', render: (r) => r.shiftName },
    {
      key: 'in',
      header: 'In / Out',
      render: (r) => `${fmtTimeShort(r.timeIn)} – ${fmtTimeShort(r.timeOut)}`,
    },
    {
      key: 'hours',
      header: 'Hours / Late',
      hideBelow: 'md',
      render: (r) => (
        <span>
          {r.workHours ?? 0}h{r.otHours ? ` (+${r.otHours} OT)` : ''}
          {r.lateMinutes > 0 ? ` · ${r.lateMinutes}m late` : ''}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant={attendanceBadgeVariant(r.status)}>{r.status}</Badge>,
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: 'Actions',
            align: 'right' as const,
            render: (r: AttendanceDto) => (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <button
                  type="button"
                  className="ui-icon-btn"
                  title="Edit"
                  onClick={() => setEditTarget(r)}
                >
                  <Edit2 size={14} />
                </button>
                <button
                  type="button"
                  className="ui-icon-btn ui-icon-btn-danger"
                  title="Delete"
                  onClick={() => setDelTarget(r)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput
          value={list.search}
          onChange={list.setSearch}
          placeholder="Search code or employee…"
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
            onChange={(e) => list.setFilter('status', e.target.value as AttendanceStatus | '')}
          >
            <option value="">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Input
            type="date"
            aria-label="From date"
            value={list.filters.fromDate}
            onChange={(e) => list.setFilter('fromDate', e.target.value)}
          />
        </div>
        <div className="ui-filter-item">
          <Input
            type="date"
            aria-label="To date"
            value={list.filters.toDate}
            onChange={(e) => list.setFilter('toDate', e.target.value)}
          />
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

      {editTarget && (
        <EditAttendanceModal record={editTarget} onClose={() => setEditTarget(null)} />
      )}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title="Delete attendance record?"
        message={
          delTarget
            ? `Delete attendance for ${delTarget.employeeName} on ${fmtDate(delTarget.attendanceDate)}?`
            : ''
        }
        busy={delMut.isPending}
      />
    </div>
  );
}

function CalendarTab() {
  const now = new Date();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card" style={{ padding: 16 }}>
        <FormGrid cols={2}>
          <Field label="Employee" required>
            <EmployeePicker value={employeeId} onChange={setEmployeeId} />
          </Field>
          <Field label="Month">
            <Input
              type="month"
              value={`${year}-${String(month).padStart(2, '0')}`}
              onChange={(e) => {
                const [y, m] = e.target.value.split('-').map(Number);
                if (y && m) {
                  setYear(y);
                  setMonth(m);
                }
              }}
            />
          </Field>
        </FormGrid>
      </div>

      {employeeId ? (
        <AttendanceCalendarView
          employeeId={employeeId}
          year={year}
          month={month}
          onMonthChange={(y, m) => {
            setYear(y);
            setMonth(m);
          }}
        />
      ) : (
        <EmptyState
          title="Select an employee"
          description="Pick an employee above to view their monthly attendance calendar."
        />
      )}
    </div>
  );
}

function UploadTab() {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<BiometricUploadResultDto | null>(null);

  const mut = useMutation({
    mutationFn: () => attendanceApi.upload(file!),
    onSuccess: (res) => {
      setResult(res.data ?? null);
      toast.success(res.message || 'Biometric file processed');
      qc.invalidateQueries({ queryKey: ['attendance-records'] });
      qc.invalidateQueries({ queryKey: ['attendance-daily-summary'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 6 }}>
          Upload Biometric CSV / ZKTeco Excel
        </h3>
        <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)', marginBottom: 14 }}>
          Accepted formats: <code>.csv</code>, <code>.txt</code>, or <code>.xlsx</code> with columns
          <code> EmployeeCode, Date, TimeIn, TimeOut</code>. Existing manual edits are preserved.
        </p>

        <FormGrid cols={2}>
          <Field label="Biometric Punch File (.csv / .xlsx)" required>
            <Input
              type="file"
              accept=".csv,.txt,.xlsx"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </Field>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={!file || mut.isPending}
              onClick={() => mut.mutate()}
              style={{ padding: '10px 18px', fontSize: 14 }}
            >
              <Upload size={15} /> {mut.isPending ? 'Uploading…' : 'Process File'}
            </button>
          </div>
        </FormGrid>
      </div>

      {result && (
        <>
          <StatCards
            items={[
              { key: 'total', label: 'Total Rows', value: result.totalRows },
              { key: 'inserted', label: 'Inserted', value: result.insertedCount },
              { key: 'updated', label: 'Updated', value: result.updatedCount },
              { key: 'skipped', label: 'Skipped / Errors', value: result.skippedCount },
            ]}
          />

          {result.errors.length > 0 && (
            <DataTable
              columns={[
                { key: 'row', header: 'Row #', render: (e) => e.rowNumber },
                { key: 'code', header: 'Employee Code', render: (e) => e.employeeCode || '—' },
                { key: 'msg', header: 'Error', render: (e) => e.message },
              ]}
              data={result.errors}
              rowKey={(e) => `${e.rowNumber}-${e.employeeCode ?? ''}`}
            />
          )}
        </>
      )}
    </div>
  );
}

function MonthlySummaryTab() {
  const now = new Date();
  const { departments } = useLookups();
  const list = usePagedList<{
    year: number;
    month: number;
    departmentId: string;
  }>({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    departmentId: '',
  });

  const q = useQuery({
    queryKey: [
      'attendance-monthly-summary',
      list.page,
      list.pageSize,
      list.debouncedSearch,
      list.filters,
    ],
    queryFn: () =>
      attendanceApi
        .getMonthlySummary({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          year: list.filters.year,
          month: list.filters.month,
          departmentId: list.filters.departmentId ? Number(list.filters.departmentId) : undefined,
        })
        .then((r) => r.data!),
  });

  const columns: Column<MonthlyAttendanceSummaryDto>[] = [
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
    { key: 'present', header: 'Present', align: 'right', render: (r) => r.presentDays },
    { key: 'late', header: 'Late', align: 'right', render: (r) => r.lateDays },
    { key: 'half', header: 'Half', align: 'right', hideBelow: 'md', render: (r) => r.halfDays },
    { key: 'absent', header: 'Absent', align: 'right', render: (r) => r.absentDays },
    { key: 'leave', header: 'Leave', align: 'right', hideBelow: 'md', render: (r) => r.leaveDays },
    {
      key: 'hours',
      header: 'Work / OT',
      align: 'right',
      hideBelow: 'lg',
      render: (r) => `${r.totalWorkHours}h / ${r.totalOTHours}h`,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput
          value={list.search}
          onChange={list.setSearch}
          placeholder="Search employee…"
        />
        <div className="ui-filter-item">
          <Input
            type="month"
            value={`${list.filters.year}-${String(list.filters.month).padStart(2, '0')}`}
            onChange={(e) => {
              const [y, m] = e.target.value.split('-').map(Number);
              if (y && m) {
                list.setFilter('year', y);
                list.setFilter('month', m);
              }
            }}
          />
        </div>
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
        <span style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)' }}>
          {monthName(list.filters.month, list.filters.year)}
        </span>
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={q.data?.items ?? []}
            rowKey={(r) => r.employeeId}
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

function MarkSingleModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { shifts } = useLookups();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [date, setDate] = useState(() => fmtDateInput(new Date()));
  const [timeIn, setTimeIn] = useState('09:00');
  const [timeOut, setTimeOut] = useState('17:00');
  const [shiftId, setShiftId] = useState('');
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [remarks, setRemarks] = useState('');

  const mut = useMutation({
    mutationFn: () =>
      attendanceApi.mark({
        employeeId: employeeId!,
        attendanceDate: date,
        timeIn: timeIn || null,
        timeOut: timeOut || null,
        shiftId: shiftId ? Number(shiftId) : null,
        status: status || null,
        remarks: remarks || null,
      }),
    onSuccess: () => {
      toast.success('Attendance marked');
      qc.invalidateQueries({ queryKey: ['attendance-records'] });
      qc.invalidateQueries({ queryKey: ['attendance-daily-summary'] });
      qc.invalidateQueries({ queryKey: ['attendance-daily-existing'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Mark Attendance"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!employeeId || !date || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Save'}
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
        <Field label="Date" required>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Shift Override">
          <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
            <option value="">Auto (Roster / Employee / Default)</option>
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Time In">
          <Input type="time" value={timeIn} onChange={(e) => setTimeIn(e.target.value)} />
        </Field>
        <Field label="Time Out">
          <Input type="time" value={timeOut} onChange={(e) => setTimeOut(e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as AttendanceStatus | '')}>
            <option value="">Auto-calculate</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </Field>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Remarks">
            <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </Field>
        </div>
      </FormGrid>
    </Modal>
  );
}

function EditAttendanceModal({
  record,
  onClose,
}: {
  record: AttendanceDto;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { shifts } = useLookups();
  const [timeIn, setTimeIn] = useState(record.timeIn ? record.timeIn.slice(0, 5) : '');
  const [timeOut, setTimeOut] = useState(record.timeOut ? record.timeOut.slice(0, 5) : '');
  const [shiftId, setShiftId] = useState(String(record.shiftId));
  const [status, setStatus] = useState<AttendanceStatus | ''>(record.status);
  const [remarks, setRemarks] = useState(record.remarks ?? '');

  const mut = useMutation({
    mutationFn: () =>
      attendanceApi.update(record.id, {
        timeIn: timeIn || null,
        timeOut: timeOut || null,
        shiftId: shiftId ? Number(shiftId) : null,
        status: status || null,
        remarks: remarks || null,
      }),
    onSuccess: () => {
      toast.success('Attendance updated');
      qc.invalidateQueries({ queryKey: ['attendance-records'] });
      qc.invalidateQueries({ queryKey: ['attendance-daily-summary'] });
      qc.invalidateQueries({ queryKey: ['attendance-daily-existing'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit Attendance · ${record.employeeName}`}
      subtitle={fmtDate(record.attendanceDate)}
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
            {mut.isPending ? 'Saving…' : 'Update'}
          </button>
        </>
      }
    >
      <FormGrid cols={2}>
        <Field label="Time In">
          <Input type="time" value={timeIn} onChange={(e) => setTimeIn(e.target.value)} />
        </Field>
        <Field label="Time Out">
          <Input type="time" value={timeOut} onChange={(e) => setTimeOut(e.target.value)} />
        </Field>
        <Field label="Shift">
          <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as AttendanceStatus | '')}>
            <option value="">Auto-calculate</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </Field>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Remarks">
            <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </Field>
        </div>
      </FormGrid>
    </Modal>
  );
}
