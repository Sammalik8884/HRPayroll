import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Moon,
  Plus,
  RefreshCw,
  Trash2,
  X,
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
  Skeleton,
  Tabs,
  type Column,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { useLookups } from '@/hooks/useLookups';
import { usePagedList } from '@/hooks/usePagedList';
import {
  attendanceApi,
  fmtTimeShort,
  type RamzanSettingDto,
  type RosterDto,
} from '@/services/attendanceApi';
import { employeeApi } from '@/services/employeeApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput } from '@/utils/format';

export default function AttendanceSetupPage() {
  return (
    <RequirePerm perm="Attendance.Manage">
      <AttendanceSetupContent />
    </RequirePerm>
  );
}

function AttendanceSetupContent() {
  const [tab, setTab] = useState('rosters');

  return (
    <div className="ui-page">
      <PageHeader
        title="Attendance Setup"
        subtitle="Manage employee shift rosters, rotation plans, Ramzan schedules & holiday generation"
        actions={
          <Link
            to="/attendance"
            className="btn-ghost"
            style={{ padding: '9px 14px', fontSize: 14, textDecoration: 'none' }}
          >
            <ArrowLeft size={15} /> Back to Attendance
          </Link>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'rosters', label: 'Rosters', icon: <CalendarClock size={15} /> },
          { key: 'ramzan', label: 'Ramzan Schedules', icon: <Moon size={15} /> },
          { key: 'holidays', label: 'Holiday Marking', icon: <CalendarPlus size={15} /> },
        ]}
      />

      {tab === 'rosters' && <RostersTab />}
      {tab === 'ramzan' && <RamzanTab />}
      {tab === 'holidays' && <HolidaysTab />}
    </div>
  );
}

function RostersTab() {
  const qc = useQueryClient();
  const { departments, shifts } = useLookups();
  const list = usePagedList<{ departmentId: string; shiftId: string }>({
    departmentId: '',
    shiftId: '',
  });
  const [assignOpen, setAssignOpen] = useState(false);
  const [rotationOpen, setRotationOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<RosterDto | null>(null);

  const q = useQuery({
    queryKey: ['rosters', list.page, list.pageSize, list.debouncedSearch, list.filters],
    queryFn: () =>
      attendanceApi
        .getRosters({
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch || undefined,
          departmentId: list.filters.departmentId ? Number(list.filters.departmentId) : undefined,
          shiftId: list.filters.shiftId ? Number(list.filters.shiftId) : undefined,
        })
        .then((r) => r.data!),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => attendanceApi.deleteRoster(id),
    onSuccess: () => {
      toast.success('Roster removed');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['rosters'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<RosterDto>[] = [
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
      key: 'shift',
      header: 'Shift',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500 }}>{r.shiftName}</div>
          <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>
            {fmtTimeShort(r.shiftStartTime)} – {fmtTimeShort(r.shiftEndTime)}
          </div>
        </div>
      ),
    },
    {
      key: 'range',
      header: 'Period',
      render: (r) => `${fmtDate(r.startDate)} → ${fmtDate(r.endDate)}`,
    },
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
        <button
          type="button"
          className="ui-icon-btn ui-icon-btn-danger"
          title="Delete Roster"
          onClick={() => setDelTarget(r)}
        >
          <Trash2 size={14} />
        </button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setRotationOpen(true)}
          style={{ padding: '9px 14px', fontSize: 14 }}
        >
          <RefreshCw size={15} /> Generate Rotation
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setAssignOpen(true)}
          style={{ padding: '9px 16px', fontSize: 14 }}
        >
          <Plus size={15} /> Assign Roster
        </button>
      </div>

      <FilterBar>
        <SearchInput
          value={list.search}
          onChange={list.setSearch}
          placeholder="Search employee or shift…"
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
            value={list.filters.shiftId}
            onChange={(e) => list.setFilter('shiftId', e.target.value)}
          >
            <option value="">All Shifts</option>
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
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

      {assignOpen && <AssignRosterModal onClose={() => setAssignOpen(false)} />}
      {rotationOpen && <GenerateRotationModal onClose={() => setRotationOpen(false)} />}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title="Delete roster assignment?"
        message={
          delTarget
            ? `Remove ${delTarget.shiftName} roster for ${delTarget.employeeName}?`
            : ''
        }
        busy={delMut.isPending}
      />
    </div>
  );
}

function AssignRosterModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { shifts } = useLookups();
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [shiftId, setShiftId] = useState('');
  const [startDate, setStartDate] = useState(() => fmtDateInput(new Date()));
  const [endDate, setEndDate] = useState(() => fmtDateInput(new Date()));

  const mut = useMutation({
    mutationFn: () =>
      attendanceApi.assignRoster({
        employeeId: employeeId!,
        shiftId: Number(shiftId),
        startDate,
        endDate,
        isActive: true,
      }),
    onSuccess: () => {
      toast.success('Roster assigned (overlapping rosters replaced)');
      qc.invalidateQueries({ queryKey: ['rosters'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Assign Shift Roster"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!employeeId || !shiftId || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Assign'}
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
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Shift" required>
            <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
              <option value="">Choose shift…</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.startTime}–{s.endTime})
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Start Date" required>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
        <Field label="End Date" required>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

function GenerateRotationModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { shifts } = useLookups();
  const [selectedEmps, setSelectedEmps] = useState<Array<{ id: number; label: string }>>([]);
  const [pickerId, setPickerId] = useState<number | null>(null);
  const [shiftIds, setShiftIds] = useState<number[]>([]);
  const [startDate, setStartDate] = useState(() => fmtDateInput(new Date()));
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 27);
    return fmtDateInput(d);
  });
  const [rotationWeeks, setRotationWeeks] = useState('1');

  const lookupQ = useQuery({
    queryKey: ['employees-lookup', ''],
    queryFn: () => employeeApi.lookup('').then((r) => r.data ?? []),
  });

  const addEmployeeChip = (id: number | null) => {
    setPickerId(id);
    if (!id) return;
    if (selectedEmps.some((e) => e.id === id)) {
      setPickerId(null);
      return;
    }
    const found = (lookupQ.data ?? []).find((e) => e.id === id);
    const label = found ? `${found.employeeCode} · ${found.fullName}` : `Employee #${id}`;
    setSelectedEmps((prev) => [...prev, { id, label }]);
    setPickerId(null);
  };

  const toggleShift = (id: number) => {
    setShiftIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const mut = useMutation({
    mutationFn: () =>
      attendanceApi.generateRotation({
        employeeIds: selectedEmps.map((e) => e.id),
        shiftIds,
        startDate,
        endDate,
        rotationWeeks: Math.max(1, Number(rotationWeeks) || 1),
      }),
    onSuccess: (res) => {
      toast.success(
        `Generated ${res.data?.rostersCreated ?? 0} roster block(s) for ${res.data?.employeesProcessed ?? 0} employee(s)`
      );
      qc.invalidateQueries({ queryKey: ['rosters'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Generate Shift Rotation"
      subtitle="Automatically rotate selected shifts across weeks for multiple employees"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={selectedEmps.length === 0 || shiftIds.length === 0 || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Generating…' : 'Generate Rotation'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Add Employees" required>
          <EmployeePicker
            value={pickerId}
            onChange={addEmployeeChip}
            placeholder="Pick an employee to add…"
          />
          {selectedEmps.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {selectedEmps.map((e) => (
                <span
                  key={e.id}
                  className="badge-info"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px' }}
                >
                  {e.label}
                  <button
                    type="button"
                    onClick={() => setSelectedEmps((prev) => prev.filter((x) => x.id !== e.id))}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      color: 'inherit',
                    }}
                    aria-label={`Remove ${e.label}`}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </Field>

        <Field label="Rotation Shifts (in order)" required>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {shifts.map((s) => {
              const checked = shiftIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-buttons)',
                    border: '1px solid rgba(18,23,24,0.16)',
                    background: checked ? 'var(--color-honey)' : 'var(--color-paper)',
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleShift(s.id)}
                  />
                  <span>{s.name}</span>
                </label>
              );
            })}
          </div>
        </Field>

        <FormGrid cols={3}>
          <Field label="Start Date" required>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label="End Date" required>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
          <Field label="Rotation Weeks" required>
            <Input
              type="number"
              min={1}
              max={52}
              value={rotationWeeks}
              onChange={(e) => setRotationWeeks(e.target.value)}
            />
          </Field>
        </FormGrid>
      </div>
    </Modal>
  );
}

function RamzanTab() {
  const qc = useQueryClient();
  const { shifts } = useLookups();
  const [modalOpen, setModalOpen] = useState(false);
  const [mapModalFor, setMapModalFor] = useState<RamzanSettingDto | null>(null);
  const [delTarget, setDelTarget] = useState<RamzanSettingDto | null>(null);

  const q = useQuery({
    queryKey: ['ramzan-settings'],
    queryFn: () => attendanceApi.getRamzanSettings().then((r) => r.data ?? []),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => attendanceApi.deleteRamzanSetting(id),
    onSuccess: () => {
      toast.success('Ramzan schedule deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['ramzan-settings'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const removeMapMut = useMutation({
    mutationFn: ({ ramzanId, mapId }: { ramzanId: number; mapId: number }) =>
      attendanceApi.removeRamzanShiftMap(ramzanId, mapId),
    onSuccess: () => {
      toast.success('Shift mapping removed');
      qc.invalidateQueries({ queryKey: ['ramzan-settings'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setModalOpen(true)}
          style={{ padding: '9px 16px', fontSize: 14 }}
        >
          <Plus size={15} /> Add Ramzan Year
        </button>
      </div>

      {q.isLoading ? (
        <Skeleton height={160} />
      ) : q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (q.data ?? []).length === 0 ? (
        <div className="card" style={{ padding: 28, textAlign: 'center', color: 'rgba(18,23,24,0.6)' }}>
          No Ramzan schedules configured yet. Add one above to map shorter Ramzan shifts automatically.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {(q.data ?? []).map((rs) => (
            <div key={rs.id} className="card" style={{ padding: 16 }}>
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
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 16 }}>Ramzan {rs.year}</strong>
                    <Badge variant={rs.isActive ? 'success' : 'neutral'}>
                      {rs.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)' }}>
                    {fmtDate(rs.startDate)} – {fmtDate(rs.endDate)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setMapModalFor(rs)}
                    style={{ padding: '7px 12px', fontSize: 13 }}
                  >
                    <Plus size={14} /> Add Shift Mapping
                  </button>
                  <button
                    type="button"
                    className="ui-icon-btn ui-icon-btn-danger"
                    title="Delete Ramzan Schedule"
                    onClick={() => setDelTarget(rs)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {rs.shiftMappings.length === 0 ? (
                <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)' }}>
                  No shift mappings yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {rs.shiftMappings.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 12px',
                        borderRadius: 'var(--radius-lg)',
                        background: 'var(--color-linen)',
                        fontSize: 13,
                      }}
                    >
                      <span>
                        <strong>{m.originalShiftName ?? 'All / Fallback Shifts'}</strong> →{' '}
                        <strong>{m.shiftName}</strong> ({fmtTimeShort(m.startTime)}–
                        {fmtTimeShort(m.endTime)}, {m.standardHours}h)
                      </span>
                      <button
                        type="button"
                        className="ui-icon-btn ui-icon-btn-danger"
                        title="Remove Mapping"
                        onClick={() =>
                          removeMapMut.mutate({ ramzanId: rs.id, mapId: m.id })
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && <RamzanModal onClose={() => setModalOpen(false)} />}
      {mapModalFor && (
        <RamzanShiftMapModal
          ramzan={mapModalFor}
          shifts={shifts}
          onClose={() => setMapModalFor(null)}
        />
      )}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete Ramzan ${delTarget?.year}?`}
        message="This removes the Ramzan window and its shift mappings."
        busy={delMut.isPending}
      />
    </div>
  );
}

function RamzanModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [startDate, setStartDate] = useState(fmtDateInput(now));
  const [endDate, setEndDate] = useState(fmtDateInput(now));
  const [isActive, setIsActive] = useState(true);

  const mut = useMutation({
    mutationFn: () =>
      attendanceApi.createRamzanSetting({
        year: Number(year),
        startDate,
        endDate,
        isActive,
      }),
    onSuccess: () => {
      toast.success('Ramzan schedule created');
      qc.invalidateQueries({ queryKey: ['ramzan-settings'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="New Ramzan Schedule"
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
            {mut.isPending ? 'Saving…' : 'Create'}
          </button>
        </>
      }
    >
      <FormGrid cols={2}>
        <Field label="Year" required>
          <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} />
        </Field>
        <Field label="Status">
          <Select
            value={isActive ? 'true' : 'false'}
            onChange={(e) => setIsActive(e.target.value === 'true')}
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </Field>
        <Field label="Start Date" required>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
        <Field label="End Date" required>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

function RamzanShiftMapModal({
  ramzan,
  shifts,
  onClose,
}: {
  ramzan: RamzanSettingDto;
  shifts: Array<{ id: number; name: string; startTime: string; endTime: string }>;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [originalShiftId, setOriginalShiftId] = useState('');
  const [shiftId, setShiftId] = useState('');

  const mut = useMutation({
    mutationFn: () =>
      attendanceApi.addRamzanShiftMap(ramzan.id, {
        originalShiftId: originalShiftId ? Number(originalShiftId) : null,
        shiftId: Number(shiftId),
      }),
    onSuccess: () => {
      toast.success('Shift mapping added');
      qc.invalidateQueries({ queryKey: ['ramzan-settings'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Map Shift for Ramzan ${ramzan.year}`}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!shiftId || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Add Mapping'}
          </button>
        </>
      }
    >
      <FormGrid cols={1}>
        <Field label="Original Regular Shift (leave blank for all/fallback)">
          <Select value={originalShiftId} onChange={(e) => setOriginalShiftId(e.target.value)}>
            <option value="">Any / Fallback Shift</option>
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.startTime}–{s.endTime})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ramzan Replacement Shift" required>
          <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
            <option value="">Choose Ramzan shift…</option>
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.startTime}–{s.endTime})
              </option>
            ))}
          </Select>
        </Field>
      </FormGrid>
    </Modal>
  );
}

function HolidaysTab() {
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState('');

  const mut = useMutation({
    mutationFn: () =>
      attendanceApi.markHolidays(Number(year), month ? Number(month) : undefined),
    onSuccess: (res) => {
      toast.success(
        `Processed ${res.data?.datesProcessed ?? 0} holiday/weekend date(s); created ${res.data?.recordsCreated ?? 0} attendance record(s).`
      );
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div className="card" style={{ padding: 20 }}>
      <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 6 }}>
        Generate Holiday & Weekend Attendance Records
      </h3>
      <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)', marginBottom: 16 }}>
        Populates missing attendance entries with <strong>Holiday</strong> (from Public Holidays) or{' '}
        <strong>WeekOff</strong> (from System Defaults) for all active employees. Existing punches
        are never overwritten.
      </p>

      <FormGrid cols={3}>
        <Field label="Year" required>
          <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} />
        </Field>
        <Field label="Month (optional)">
          <Select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Entire Year</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {new Date(2026, m - 1, 1).toLocaleString('en-US', { month: 'long' })}
              </option>
            ))}
          </Select>
        </Field>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button
            type="button"
            className="btn-primary"
            disabled={mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '10px 18px', fontSize: 14 }}
          >
            <CalendarPlus size={15} /> {mut.isPending ? 'Marking…' : 'Mark Holidays & Weekends'}
          </button>
        </div>
      </FormGrid>
    </div>
  );
}
