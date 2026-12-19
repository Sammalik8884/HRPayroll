import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Edit2, Trash2, CheckCircle2, Calendar, Sliders, Sun, Umbrella, Database } from 'lucide-react';
import {
  PageHeader, Tabs, DataTable, Pagination, FilterBar, SearchInput, Modal, ConfirmDialog,
  Field, Input, Select, FormGrid, Badge, ErrorState, Spinner, type Column,
} from '@/components/ui';
import { usePagedList } from '@/hooks/usePagedList';
import { usePermission } from '@/hooks/usePermission';
import {
  systemDefaultsApi, fiscalCalendarsApi, publicHolidaysApi, leaveTypesApi,
  type FiscalCalendarDto, type PublicHolidayDto, type LeaveTypeDto,
} from '@/services/masterDataApi';
import { systemApi, type SampleSeedResultDto } from '@/services/systemApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput } from '@/utils/format';

export default function SettingsPage() {
  const [tab, setTab] = useState('defaults');
  const canManage = usePermission('Settings.Manage');

  return (
    <div className="ui-page">
      <PageHeader
        title="Settings"
        subtitle="System parameters, fiscal years, public holidays and leave policies"
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'defaults', label: 'System Defaults', icon: <Sliders size={15} /> },
          { key: 'fiscal', label: 'Fiscal Calendars', icon: <Calendar size={15} /> },
          { key: 'holidays', label: 'Public Holidays', icon: <Sun size={15} /> },
          { key: 'leaveTypes', label: 'Leave Types', icon: <Umbrella size={15} /> },
        ]}
      />

      {tab === 'defaults' && <SystemDefaultsTab />}
      {tab === 'fiscal' && <FiscalCalendarsTab />}
      {tab === 'holidays' && <PublicHolidaysTab />}
      {tab === 'leaveTypes' && <LeaveTypesTab />}

      {canManage && <DeveloperToolsCard />}
    </div>
  );
}

// ─── Tab 1: System Defaults ──────────────────────────────────────────────────
function SystemDefaultsTab() {
  const qc = useQueryClient();
  const canEdit = usePermission('Settings.Manage');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [newKey, setNewKey] = useState('');
  const [newVal, setNewVal] = useState('');

  const q = useQuery({
    queryKey: ['system-defaults'],
    queryFn: () => systemDefaultsApi.getAll().then((r) => r.data ?? []),
  });

  useEffect(() => {
    if (q.data) {
      const next: Record<string, string> = {};
      for (const item of q.data) next[item.key] = item.value;
      setDraft(next);
    }
  }, [q.data]);

  const saveMut = useMutation({
    mutationFn: () => {
      const items = Object.entries(draft).map(([key, value]) => ({ key, value }));
      return systemDefaultsApi.bulkUpsert(items);
    },
    onSuccess: () => {
      toast.success('System defaults saved');
      qc.invalidateQueries({ queryKey: ['system-defaults'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const addCustom = () => {
    const k = newKey.trim();
    if (!k) return;
    setDraft((prev) => ({ ...prev, [k]: newVal }));
    setNewKey('');
    setNewVal('');
  };

  if (q.isError) return <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />;

  const keys = Object.keys(draft).sort();

  return (
    <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Configuration Keys</h2>
          <p style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)', margin: '2px 0 0' }}>
            Controls EOBI, SESSI, attendance weekends, payroll calculation basis and code format.
          </p>
        </div>
        {canEdit && (
          <button type="button" className="btn-primary" disabled={saveMut.isPending} onClick={() => saveMut.mutate()} style={{ padding: '9px 18px', fontSize: 14 }}>
            {saveMut.isPending ? <Spinner size={14} /> : <Save size={14} />} Save All
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {keys.map((k) => {
          const val = draft[k] ?? '';
          const isBool = val === 'true' || val === 'false';
          return (
            <div
              key={k}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 10,
                alignItems: 'center',
                padding: '10px 12px',
                background: 'var(--color-linen)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <code style={{ fontSize: 13, fontWeight: 600, wordBreak: 'break-all' }}>{k}</code>
              {isBool ? (
                <Select
                  disabled={!canEdit}
                  value={val}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [k]: e.target.value }))}
                >
                  <option value="true">true</option>
                  <option value="false">false</option>
                </Select>
              ) : (
                <Input
                  disabled={!canEdit}
                  value={val}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [k]: e.target.value }))}
                />
              )}
            </div>
          );
        })}
      </div>

      {canEdit && (
        <div style={{ borderTop: '1px solid rgba(18,23,24,0.08)', paddingTop: 14 }}>
          <FormGrid cols={3}>
            <Field label="New Key">
              <Input value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="e.g. Company.Currency" />
            </Field>
            <Field label="Value">
              <Input value={newVal} onChange={(e) => setNewVal(e.target.value)} placeholder="Value" />
            </Field>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button type="button" className="btn-ghost" onClick={addCustom} style={{ padding: '9px 16px', fontSize: 14, width: '100%', justifyContent: 'center' }}>
                <Plus size={14} /> Add Key
              </button>
            </div>
          </FormGrid>
        </div>
      )}
    </div>
  );
}

// ─── Tab 2: Fiscal Calendars ─────────────────────────────────────────────────
function FiscalCalendarsTab() {
  const qc = useQueryClient();
  const canEdit = usePermission('Settings.Manage');
  const { page, setPage, pageSize, setPageSize, search, debouncedSearch, setSearch } = usePagedList({});
  const [modal, setModal] = useState<'create' | FiscalCalendarDto | null>(null);
  const [delTarget, setDelTarget] = useState<FiscalCalendarDto | null>(null);

  const q = useQuery({
    queryKey: ['fiscal-calendars', page, pageSize, debouncedSearch],
    queryFn: () => fiscalCalendarsApi.getPaged({ page, pageSize, search: debouncedSearch || undefined }).then((r) => r.data!),
  });

  const setCurrentMut = useMutation({
    mutationFn: (id: number) => fiscalCalendarsApi.setCurrent(id),
    onSuccess: () => {
      toast.success('Current fiscal year updated');
      qc.invalidateQueries({ queryKey: ['fiscal-calendars'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => fiscalCalendarsApi.remove(id),
    onSuccess: () => {
      toast.success('Fiscal calendar deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['fiscal-calendars'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<FiscalCalendarDto>[] = [
    { key: 'year', header: 'Year', render: (f) => <span style={{ fontWeight: 600 }}>{f.year}</span> },
    { key: 'startDate', header: 'Start Date', render: (f) => fmtDate(f.startDate) },
    { key: 'endDate', header: 'End Date', render: (f) => fmtDate(f.endDate) },
    {
      key: 'isCurrent',
      header: 'Status',
      render: (f) => (f.isCurrent ? <Badge variant="success">Current</Badge> : <Badge variant="neutral">Inactive</Badge>),
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            align: 'right' as const,
            render: (f: FiscalCalendarDto) => (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                {!f.isCurrent && (
                  <button type="button" className="ui-icon-btn" title="Set as Current" onClick={() => setCurrentMut.mutate(f.id)}>
                    <CheckCircle2 size={15} />
                  </button>
                )}
                <button type="button" className="ui-icon-btn" title="Edit" onClick={() => setModal(f)}>
                  <Edit2 size={14} />
                </button>
                <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete" onClick={() => setDelTarget(f)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const paged = q.data;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Filter by year…" />
        {canEdit && (
          <button type="button" className="btn-primary" onClick={() => setModal('create')} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Add Fiscal Year
          </button>
        )}
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable columns={columns} data={paged?.items ?? []} rowKey={(f) => f.id} loading={q.isLoading} />
          {paged && (
            <Pagination page={paged.page} pageSize={paged.pageSize} totalCount={paged.totalCount} totalPages={paged.totalPages} onPageChange={setPage} onPageSizeChange={setPageSize} />
          )}
        </>
      )}

      {modal && <FiscalFormModal initial={modal === 'create' ? undefined : modal} onClose={() => setModal(null)} />}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete fiscal year ${delTarget?.year}?`}
        message="This cannot be undone."
        busy={delMut.isPending}
      />
    </div>
  );
}

function FiscalFormModal({ initial, onClose }: { initial?: FiscalCalendarDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [year, setYear] = useState(String(initial?.year ?? new Date().getFullYear()));
  const [startDate, setStartDate] = useState(initial ? fmtDateInput(initial.startDate) : `${new Date().getFullYear()}-07-01`);
  const [endDate, setEndDate] = useState(initial ? fmtDateInput(initial.endDate) : `${new Date().getFullYear() + 1}-06-30`);
  const [isCurrent, setIsCurrent] = useState(initial?.isCurrent ?? false);

  const mut = useMutation({
    mutationFn: () => {
      const payload = { year: Number(year), startDate, endDate, isCurrent };
      return initial ? fiscalCalendarsApi.update(initial.id, payload) : fiscalCalendarsApi.create(payload);
    },
    onSuccess: () => {
      toast.success(initial ? 'Fiscal calendar updated' : 'Fiscal calendar created');
      qc.invalidateQueries({ queryKey: ['fiscal-calendars'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit Fiscal Calendar' : 'Add Fiscal Calendar'}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Year" required>
          <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} />
        </Field>
        <FormGrid cols={2}>
          <Field label="Start Date" required>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label="End Date" required>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
        </FormGrid>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={isCurrent} onChange={(e) => setIsCurrent(e.target.checked)} />
          Set as Current Fiscal Year
        </label>
      </div>
    </Modal>
  );
}

// ─── Tab 3: Public Holidays ──────────────────────────────────────────────────
function PublicHolidaysTab() {
  const qc = useQueryClient();
  const canEdit = usePermission('MasterData.Manage');
  const { page, setPage, pageSize, setPageSize, search, debouncedSearch, setSearch, filters, setFilter } =
    usePagedList<{ year: string }>({ year: String(new Date().getFullYear()) });
  const [modal, setModal] = useState<'create' | PublicHolidayDto | null>(null);
  const [delTarget, setDelTarget] = useState<PublicHolidayDto | null>(null);

  const q = useQuery({
    queryKey: ['public-holidays', page, pageSize, debouncedSearch, filters.year],
    queryFn: () =>
      publicHolidaysApi
        .getPaged({ page, pageSize, search: debouncedSearch || undefined, year: filters.year ? Number(filters.year) : undefined })
        .then((r) => r.data!),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => publicHolidaysApi.remove(id),
    onSuccess: () => {
      toast.success('Holiday deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['public-holidays'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<PublicHolidayDto>[] = [
    { key: 'name', header: 'Holiday', render: (h) => <span style={{ fontWeight: 500 }}>{h.name}</span> },
    { key: 'date', header: 'Date', render: (h) => fmtDate(h.date) },
    {
      key: 'recurring',
      header: 'Recurrence',
      render: (h) => <Badge variant={h.isRecurringYearly ? 'info' : 'neutral'}>{h.isRecurringYearly ? 'Yearly' : 'One-time'}</Badge>,
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            align: 'right' as const,
            render: (h: PublicHolidayDto) => (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <button type="button" className="ui-icon-btn" title="Edit" onClick={() => setModal(h)}><Edit2 size={14} /></button>
                <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete" onClick={() => setDelTarget(h)}><Trash2 size={14} /></button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const paged = q.data;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search holiday…" />
        <div className="ui-filter-item">
          <Input type="number" value={filters.year} onChange={(e) => setFilter('year', e.target.value)} placeholder="Year (blank = all)" />
        </div>
        {canEdit && (
          <button type="button" className="btn-primary" onClick={() => setModal('create')} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Add Holiday
          </button>
        )}
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable columns={columns} data={paged?.items ?? []} rowKey={(h) => h.id} loading={q.isLoading} />
          {paged && (
            <Pagination page={paged.page} pageSize={paged.pageSize} totalCount={paged.totalCount} totalPages={paged.totalPages} onPageChange={setPage} onPageSizeChange={setPageSize} />
          )}
        </>
      )}

      {modal && <HolidayFormModal initial={modal === 'create' ? undefined : modal} onClose={() => setModal(null)} />}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete "${delTarget?.name}"?`}
        message="Holiday record will be removed."
        busy={delMut.isPending}
      />
    </div>
  );
}

function HolidayFormModal({ initial, onClose }: { initial?: PublicHolidayDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [date, setDate] = useState(initial ? fmtDateInput(initial.date) : '');
  const [isRecurringYearly, setIsRecurringYearly] = useState(initial?.isRecurringYearly ?? false);

  const mut = useMutation({
    mutationFn: () => {
      const payload = { name, date, isRecurringYearly };
      return initial ? publicHolidaysApi.update(initial.id, payload) : publicHolidaysApi.create(payload);
    },
    onSuccess: () => {
      toast.success(initial ? 'Holiday updated' : 'Holiday created');
      qc.invalidateQueries({ queryKey: ['public-holidays'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit Holiday' : 'Add Holiday'}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || !name.trim() || !date} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Holiday Name" required><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Date" required><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={isRecurringYearly} onChange={(e) => setIsRecurringYearly(e.target.checked)} />
          Recurring every year
        </label>
      </div>
    </Modal>
  );
}

// ─── Tab 4: Leave Types ──────────────────────────────────────────────────────
function LeaveTypesTab() {
  const qc = useQueryClient();
  const canEdit = usePermission('MasterData.Manage');
  const { page, setPage, pageSize, setPageSize, search, debouncedSearch, setSearch } = usePagedList({});
  const [modal, setModal] = useState<'create' | LeaveTypeDto | null>(null);
  const [delTarget, setDelTarget] = useState<LeaveTypeDto | null>(null);

  const q = useQuery({
    queryKey: ['leave-types', page, pageSize, debouncedSearch],
    queryFn: () => leaveTypesApi.getPaged({ page, pageSize, search: debouncedSearch || undefined }).then((r) => r.data!),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => leaveTypesApi.remove(id),
    onSuccess: () => {
      toast.success('Leave type deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['leave-types'] });
      qc.invalidateQueries({ queryKey: ['lookup', 'leaveTypes'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<LeaveTypeDto>[] = [
    { key: 'name', header: 'Name', render: (lt) => <span style={{ fontWeight: 500 }}>{lt.name}</span> },
    { key: 'isPaid', header: 'Paid', render: (lt) => <Badge variant={lt.isPaid ? 'success' : 'warning'}>{lt.isPaid ? 'Paid' : 'Unpaid'}</Badge> },
    {
      key: 'carry',
      header: 'Carry Forward',
      render: (lt) => lt.isCarryForwardable ? `Up to ${lt.maxCarryForwardDays} days` : 'No',
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            align: 'right' as const,
            render: (lt: LeaveTypeDto) => (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <button type="button" className="ui-icon-btn" title="Edit" onClick={() => setModal(lt)}><Edit2 size={14} /></button>
                <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete" onClick={() => setDelTarget(lt)}><Trash2 size={14} /></button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const paged = q.data;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search leave type…" />
        {canEdit && (
          <button type="button" className="btn-primary" onClick={() => setModal('create')} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Add Leave Type
          </button>
        )}
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable columns={columns} data={paged?.items ?? []} rowKey={(lt) => lt.id} loading={q.isLoading} />
          {paged && (
            <Pagination page={paged.page} pageSize={paged.pageSize} totalCount={paged.totalCount} totalPages={paged.totalPages} onPageChange={setPage} onPageSizeChange={setPageSize} />
          )}
        </>
      )}

      {modal && <LeaveTypeFormModal initial={modal === 'create' ? undefined : modal} onClose={() => setModal(null)} />}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete "${delTarget?.name}"?`}
        message="Leave types linked to quotas or requests cannot be deleted."
        busy={delMut.isPending}
      />
    </div>
  );
}

function LeaveTypeFormModal({ initial, onClose }: { initial?: LeaveTypeDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [isPaid, setIsPaid] = useState(initial?.isPaid ?? true);
  const [isCarryForwardable, setIsCarryForwardable] = useState(initial?.isCarryForwardable ?? true);
  const [maxCarry, setMaxCarry] = useState(String(initial?.maxCarryForwardDays ?? 0));

  const mut = useMutation({
    mutationFn: () => {
      const payload = { name, isPaid, isCarryForwardable, maxCarryForwardDays: Number(maxCarry) || 0 };
      return initial ? leaveTypesApi.update(initial.id, payload) : leaveTypesApi.create(payload);
    },
    onSuccess: () => {
      toast.success(initial ? 'Leave type updated' : 'Leave type created');
      qc.invalidateQueries({ queryKey: ['leave-types'] });
      qc.invalidateQueries({ queryKey: ['lookup', 'leaveTypes'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit Leave Type' : 'Add Leave Type'}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || !name.trim()} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Name" required hint="Up to 20 characters (e.g. Annual, Sick, Casual)">
          <Input maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} />
          Paid Leave
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={isCarryForwardable} onChange={(e) => setIsCarryForwardable(e.target.checked)} />
          Carry Forward Eligible
        </label>
        {isCarryForwardable && (
          <Field label="Max Carry Forward Days">
            <Input type="number" min={0} value={maxCarry} onChange={(e) => setMaxCarry(e.target.value)} />
          </Field>
        )}
      </div>
    </Modal>
  );
}

// ─── Developer Tools (Seed Sample Data) ──────────────────────────────────────
function DeveloperToolsCard() {
  const qc = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<SampleSeedResultDto | null>(null);

  const seedMut = useMutation({
    mutationFn: () => systemApi.seedSampleData().then((r) => r.data!),
    onSuccess: (res) => {
      setResult(res);
      setConfirmOpen(false);
      toast.success('Sample data loaded');
      qc.invalidateQueries();
    },
    onError: (err) => {
      setConfirmOpen(false);
      toast.error(apiError(err, 'Failed to seed sample data'));
    },
  });

  return (
    <div className="card" style={{ padding: 20, marginTop: 8, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={16} /> Developer Tools
          </h3>
          <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)', margin: '4px 0 0' }}>
            Populate demo company, departments, 20 DEMO- employees, shifts, payroll rules, attendance, leaves, loans and advances (Development only).
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setConfirmOpen(true)}
          disabled={seedMut.isPending}
          style={{ padding: '9px 16px', fontSize: 13 }}
        >
          {seedMut.isPending ? <Spinner size={14} /> : <Database size={15} />}
          Load Sample Data
        </button>
      </div>

      {result && (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: 'var(--color-linen)',
            fontSize: 13,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8,
          }}
        >
          <div><strong>Companies:</strong> {result.companiesCreated}</div>
          <div><strong>Departments:</strong> {result.departmentsCreated}</div>
          <div><strong>Designations:</strong> {result.designationsCreated}</div>
          <div><strong>Grades:</strong> {result.gradesCreated}</div>
          <div><strong>Employees:</strong> {result.employeesCreated}</div>
          <div><strong>Attendance:</strong> {result.attendanceRecordsCreated}</div>
          <div><strong>Loans:</strong> {result.loansCreated}</div>
          <div><strong>Advances:</strong> {result.advancesCreated}</div>
          <div><strong>Leaves:</strong> {result.leavesCreated}</div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => seedMut.mutate()}
        danger={false}
        title="Load Sample Data?"
        message="This creates DEMO- employee records along with sample departments, grades, attendance logs, leaves, loans, and advances. It works only in Development environments and can be run once."
        confirmLabel="Load Sample Data"
        busy={seedMut.isPending}
      />
    </div>
  );
}
