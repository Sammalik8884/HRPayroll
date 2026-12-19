import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarPlus,
  Clock,
  DollarSign,
  Edit2,
  Layers,
  MinusCircle,
  PiggyBank,
  Plus,
  Settings,
  Trash2,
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
  Tabs,
  type Column,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { useLookups } from '@/hooks/useLookups';
import { usePagedList } from '@/hooks/usePagedList';
import {
  payrollApi,
  type GradeComponentDto,
  type GradeFundDto,
  type MonthAdditionDto,
  type OvertimeRuleDto,
  type PayrollComponentDto,
} from '@/services/payrollApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtMoneyExact, monthName } from '@/utils/format';

type ComponentKind = 'allowance' | 'deduction' | 'fund';

export default function PayrollSetupPage() {
  return (
    <RequirePerm perm="PayrollSetup.Manage">
      <PayrollSetupContent />
    </RequirePerm>
  );
}

function PayrollSetupContent() {
  const [tab, setTab] = useState('allowances');

  return (
    <div className="ui-page">
      <PageHeader
        title="Payroll Setup"
        subtitle="Configure allowances, deductions, provident/welfare funds, OT rules, grade templates & monthly additions"
        actions={
          <Link
            to="/settings"
            className="btn-ghost"
            style={{ padding: '9px 14px', fontSize: 14, textDecoration: 'none' }}
          >
            <Settings size={15} /> EOBI / SESSI & Rates
          </Link>
        }
      />

      <div
        className="card"
        style={{ padding: '10px 16px', background: 'var(--color-linen)', fontSize: 13 }}
      >
        Statutory contribution rates (EOBI employee/employer %, minimum wage, SESSI %, payroll days basis & negative net policy) are configured in{' '}
        <Link to="/settings" style={{ fontWeight: 600, color: 'var(--color-ink)' }}>
          System Defaults
        </Link>
        .
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'allowances', label: 'Allowances', icon: <DollarSign size={15} /> },
          { key: 'deductions', label: 'Deductions', icon: <MinusCircle size={15} /> },
          { key: 'funds', label: 'Funds', icon: <PiggyBank size={15} /> },
          { key: 'ot', label: 'Overtime Rules', icon: <Clock size={15} /> },
          { key: 'grade', label: 'Grade Components', icon: <Layers size={15} /> },
          { key: 'month', label: 'Month Additions', icon: <CalendarPlus size={15} /> },
        ]}
      />

      {tab === 'allowances' && <ComponentCrudTab kind="allowance" title="Allowance" />}
      {tab === 'deductions' && <ComponentCrudTab kind="deduction" title="Deduction" />}
      {tab === 'funds' && <ComponentCrudTab kind="fund" title="Fund" />}
      {tab === 'ot' && <OvertimeRulesTab />}
      {tab === 'grade' && <GradeComponentsTab />}
      {tab === 'month' && <MonthAdditionsTab />}
    </div>
  );
}

function ComponentCrudTab({ kind, title }: { kind: ComponentKind; title: string }) {
  const qc = useQueryClient();
  const list = usePagedList<Record<string, never>>({});
  const [modal, setModal] = useState<{ open: boolean; editing: PayrollComponentDto | null }>({
    open: false,
    editing: null,
  });
  const [delTarget, setDelTarget] = useState<PayrollComponentDto | null>(null);

  const fetchPaged = () => {
    const p = { page: list.page, pageSize: list.pageSize, search: list.debouncedSearch || undefined };
    if (kind === 'allowance') return payrollApi.getAllowances(p);
    if (kind === 'deduction') return payrollApi.getDeductions(p);
    return payrollApi.getFunds(p);
  };

  const q = useQuery({
    queryKey: ['payroll-comp', kind, list.page, list.pageSize, list.debouncedSearch],
    queryFn: () => fetchPaged().then((r) => r.data!),
  });

  const delMut = useMutation({
    mutationFn: (id: number) =>
      kind === 'allowance'
        ? payrollApi.deleteAllowance(id)
        : kind === 'deduction'
        ? payrollApi.deleteDeduction(id)
        : payrollApi.deleteFund(id),
    onSuccess: () => {
      toast.success(`${title} deleted`);
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['payroll-comp', kind] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const cols: Column<PayrollComponentDto>[] = [
    { key: 'name', header: 'Name', render: (r) => <strong>{r.name}</strong> },
    { key: 'desc', header: 'Description', render: (r) => r.description || '—' },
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
            onClick={() => setModal({ open: true, editing: r })}
            title="Edit"
          >
            <Edit2 size={14} />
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
        <SearchInput value={list.search} onChange={list.setSearch} placeholder={`Search ${title.toLowerCase()}s…`} />
        <button
          type="button"
          className="btn-primary"
          onClick={() => setModal({ open: true, editing: null })}
          style={{ padding: '9px 16px', fontSize: 14, marginLeft: 'auto' }}
        >
          <Plus size={15} /> Add {title}
        </button>
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable columns={cols} data={q.data?.items ?? []} rowKey={(r) => r.id} loading={q.isLoading} />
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

      {modal.open && (
        <ComponentModal
          kind={kind}
          title={title}
          existing={modal.editing}
          onClose={() => setModal({ open: false, editing: null })}
        />
      )}

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete ${delTarget?.name}?`}
        message={`Soft-delete this ${title.toLowerCase()}?`}
        busy={delMut.isPending}
      />
    </div>
  );
}

function ComponentModal({
  kind,
  title,
  existing,
  onClose,
}: {
  kind: ComponentKind;
  title: string;
  existing: PayrollComponentDto | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);

  const mut = useMutation({
    mutationFn: () => {
      const payload = { name: name.trim(), description: description.trim(), isActive };
      if (kind === 'allowance')
        return existing ? payrollApi.updateAllowance(existing.id, payload) : payrollApi.createAllowance(payload);
      if (kind === 'deduction')
        return existing ? payrollApi.updateDeduction(existing.id, payload) : payrollApi.createDeduction(payload);
      return existing ? payrollApi.updateFund(existing.id, payload) : payrollApi.createFund(payload);
    },
    onSuccess: () => {
      toast.success(`${title} saved`);
      qc.invalidateQueries({ queryKey: ['payroll-comp', kind] });
      qc.invalidateQueries({ queryKey: ['payroll-comp-all'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={existing ? `Edit ${title}` : `New ${title}`}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!name.trim() || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <FormGrid cols={1}>
        <Field label="Name" required>
          <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Description">
          <Input value={description} maxLength={100} onChange={(e) => setDescription(e.target.value)} />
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

function OvertimeRulesTab() {
  const qc = useQueryClient();
  const { grades } = useLookups();
  const [modal, setModal] = useState<{ open: boolean; editing: OvertimeRuleDto | null }>({
    open: false,
    editing: null,
  });
  const [delTarget, setDelTarget] = useState<OvertimeRuleDto | null>(null);

  const q = useQuery({
    queryKey: ['overtime-rules'],
    queryFn: () => payrollApi.getOvertimeRules().then((r) => r.data ?? []),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => payrollApi.deleteOvertimeRule(id),
    onSuccess: () => {
      toast.success('Overtime rule deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['overtime-rules'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setModal({ open: true, editing: null })}
          style={{ padding: '9px 16px', fontSize: 14 }}
        >
          <Plus size={15} /> Add Overtime Rule
        </button>
      </div>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <DataTable
          columns={[
            { key: 'grade', header: 'Grade', render: (r) => <strong>{r.gradeName}</strong> },
            { key: 'mult', header: 'Multiplier', align: 'right', render: (r) => `${r.multiplier}×` },
            { key: 'min', header: 'Min Hours', align: 'right', render: (r) => r.minOTHours },
            {
              key: 'max',
              header: 'Max Hours Cap',
              align: 'right',
              render: (r) => (r.maxOTHours > 0 ? r.maxOTHours : 'No cap'),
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
                    onClick={() => setModal({ open: true, editing: r })}
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="ui-icon-btn ui-icon-btn-danger"
                    onClick={() => setDelTarget(r)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
          data={q.data ?? []}
          rowKey={(r) => r.id}
          loading={q.isLoading}
        />
      )}

      {modal.open && (
        <OvertimeRuleModal
          existing={modal.editing}
          grades={grades}
          onClose={() => setModal({ open: false, editing: null })}
        />
      )}

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete overtime rule for ${delTarget?.gradeName}?`}
        message="Remove this grade's overtime multiplier configuration?"
        busy={delMut.isPending}
      />
    </div>
  );
}

function OvertimeRuleModal({
  existing,
  grades,
  onClose,
}: {
  existing: OvertimeRuleDto | null;
  grades: Array<{ id: number; name: string }>;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [gradeId, setGradeId] = useState(existing ? String(existing.gradeId) : '');
  const [multiplier, setMultiplier] = useState(existing ? String(existing.multiplier) : '1.5');
  const [minOTHours, setMinOTHours] = useState(existing ? String(existing.minOTHours) : '0');
  const [maxOTHours, setMaxOTHours] = useState(existing ? String(existing.maxOTHours) : '0');

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        gradeId: Number(gradeId),
        multiplier: Number(multiplier),
        minOTHours: Number(minOTHours) || 0,
        maxOTHours: Number(maxOTHours) || 0,
      };
      return existing
        ? payrollApi.updateOvertimeRule(existing.id, payload)
        : payrollApi.createOvertimeRule(payload);
    },
    onSuccess: () => {
      toast.success('Overtime rule saved');
      qc.invalidateQueries({ queryKey: ['overtime-rules'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={existing ? 'Edit Overtime Rule' : 'New Overtime Rule'}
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
        <Field label="Hourly Multiplier (0.1 – 5.0)" required>
          <Input
            type="number"
            step="0.1"
            min="0.1"
            max="5"
            value={multiplier}
            onChange={(e) => setMultiplier(e.target.value)}
          />
        </Field>
        <FormGrid cols={2}>
          <Field label="Min OT Hours">
            <Input type="number" min={0} value={minOTHours} onChange={(e) => setMinOTHours(e.target.value)} />
          </Field>
          <Field label="Max OT Hours (0 = no cap)">
            <Input type="number" min={0} value={maxOTHours} onChange={(e) => setMaxOTHours(e.target.value)} />
          </Field>
        </FormGrid>
      </FormGrid>
    </Modal>
  );
}

function GradeComponentsTab() {
  const qc = useQueryClient();
  const { grades } = useLookups();
  const [gradeIdStr, setGradeIdStr] = useState('');
  const gradeId = gradeIdStr ? Number(gradeIdStr) : undefined;

  const [compModal, setCompModal] = useState<{
    kind: 'allowance' | 'deduction';
    editing: GradeComponentDto | null;
  } | null>(null);
  const [fundModal, setFundModal] = useState<{ open: boolean; editing: GradeFundDto | null }>({
    open: false,
    editing: null,
  });

  const gaQ = useQuery({
    queryKey: ['grade-allowances', gradeId],
    queryFn: () => payrollApi.getGradeAllowances(gradeId).then((r) => r.data ?? []),
  });
  const gdQ = useQuery({
    queryKey: ['grade-deductions', gradeId],
    queryFn: () => payrollApi.getGradeDeductions(gradeId).then((r) => r.data ?? []),
  });
  const gfQ = useQuery({
    queryKey: ['grade-funds', gradeId],
    queryFn: () => payrollApi.getGradeFunds(gradeId).then((r) => r.data ?? []),
  });

  const allowancesQ = useQuery({
    queryKey: ['payroll-comp-all', 'allowance'],
    queryFn: () => payrollApi.getAllowances({ page: 1, pageSize: 100 }).then((r) => r.data?.items ?? []),
  });
  const deductionsQ = useQuery({
    queryKey: ['payroll-comp-all', 'deduction'],
    queryFn: () => payrollApi.getDeductions({ page: 1, pageSize: 100 }).then((r) => r.data?.items ?? []),
  });
  const fundsQ = useQuery({
    queryKey: ['payroll-comp-all', 'fund'],
    queryFn: () => payrollApi.getFunds({ page: 1, pageSize: 100 }).then((r) => r.data?.items ?? []),
  });

  const delGa = useMutation({
    mutationFn: (id: number) => payrollApi.deleteGradeAllowance(id),
    onSuccess: () => {
      toast.success('Removed');
      qc.invalidateQueries({ queryKey: ['grade-allowances'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });
  const delGd = useMutation({
    mutationFn: (id: number) => payrollApi.deleteGradeDeduction(id),
    onSuccess: () => {
      toast.success('Removed');
      qc.invalidateQueries({ queryKey: ['grade-deductions'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });
  const delGf = useMutation({
    mutationFn: (id: number) => payrollApi.deleteGradeFund(id),
    onSuccess: () => {
      toast.success('Removed');
      qc.invalidateQueries({ queryKey: ['grade-funds'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <FilterBar>
        <div className="ui-filter-item">
          <Select value={gradeIdStr} onChange={(e) => setGradeIdStr(e.target.value)}>
            <option value="">All Grades</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        </div>
      </FilterBar>

      {/* Grade Allowances */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 500 }}>Grade Allowances</h3>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setCompModal({ kind: 'allowance', editing: null })}
            style={{ padding: '7px 14px', fontSize: 13 }}
          >
            <Plus size={14} /> Add Grade Allowance
          </button>
        </div>
        <DataTable
          columns={[
            { key: 'grade', header: 'Grade', render: (r) => <strong>{r.gradeName}</strong> },
            { key: 'comp', header: 'Allowance', render: (r) => r.componentName },
            { key: 'amt', header: 'Default Amount', align: 'right', render: (r) => fmtMoneyExact(r.amount) },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (r) => (
                <div style={{ display: 'inline-flex', gap: 6 }}>
                  <button
                    type="button"
                    className="ui-icon-btn"
                    onClick={() => setCompModal({ kind: 'allowance', editing: r })}
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="ui-icon-btn ui-icon-btn-danger"
                    onClick={() => delGa.mutate(r.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
          data={gaQ.data ?? []}
          rowKey={(r) => r.id}
          loading={gaQ.isLoading}
        />
      </div>

      {/* Grade Deductions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 500 }}>Grade Deductions</h3>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setCompModal({ kind: 'deduction', editing: null })}
            style={{ padding: '7px 14px', fontSize: 13 }}
          >
            <Plus size={14} /> Add Grade Deduction
          </button>
        </div>
        <DataTable
          columns={[
            { key: 'grade', header: 'Grade', render: (r) => <strong>{r.gradeName}</strong> },
            { key: 'comp', header: 'Deduction', render: (r) => r.componentName },
            { key: 'amt', header: 'Default Amount', align: 'right', render: (r) => fmtMoneyExact(r.amount) },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (r) => (
                <div style={{ display: 'inline-flex', gap: 6 }}>
                  <button
                    type="button"
                    className="ui-icon-btn"
                    onClick={() => setCompModal({ kind: 'deduction', editing: r })}
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="ui-icon-btn ui-icon-btn-danger"
                    onClick={() => delGd.mutate(r.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
          data={gdQ.data ?? []}
          rowKey={(r) => r.id}
          loading={gdQ.isLoading}
        />
      </div>

      {/* Grade Funds */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 500 }}>Grade Funds (% of Basic)</h3>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setFundModal({ open: true, editing: null })}
            style={{ padding: '7px 14px', fontSize: 13 }}
          >
            <Plus size={14} /> Add Grade Fund
          </button>
        </div>
        <DataTable
          columns={[
            { key: 'grade', header: 'Grade', render: (r) => <strong>{r.gradeName}</strong> },
            { key: 'fund', header: 'Fund', render: (r) => r.fundName },
            {
              key: 'emp',
              header: 'Employee %',
              align: 'right',
              render: (r) => `${r.employeeSharePercent}%`,
            },
            {
              key: 'er',
              header: 'Employer %',
              align: 'right',
              render: (r) => `${r.employerSharePercent}%`,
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
                    onClick={() => setFundModal({ open: true, editing: r })}
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="ui-icon-btn ui-icon-btn-danger"
                    onClick={() => delGf.mutate(r.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
          data={gfQ.data ?? []}
          rowKey={(r) => r.id}
          loading={gfQ.isLoading}
        />
      </div>

      {compModal && (
        <GradeComponentModal
          kind={compModal.kind}
          existing={compModal.editing}
          defaultGradeId={gradeIdStr}
          grades={grades}
          items={compModal.kind === 'allowance' ? allowancesQ.data ?? [] : deductionsQ.data ?? []}
          onClose={() => setCompModal(null)}
        />
      )}

      {fundModal.open && (
        <GradeFundModal
          existing={fundModal.editing}
          defaultGradeId={gradeIdStr}
          grades={grades}
          funds={fundsQ.data ?? []}
          onClose={() => setFundModal({ open: false, editing: null })}
        />
      )}
    </div>
  );
}

function GradeComponentModal({
  kind,
  existing,
  defaultGradeId,
  grades,
  items,
  onClose,
}: {
  kind: 'allowance' | 'deduction';
  existing: GradeComponentDto | null;
  defaultGradeId: string;
  grades: Array<{ id: number; name: string }>;
  items: PayrollComponentDto[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [gradeId, setGradeId] = useState(existing ? String(existing.gradeId) : defaultGradeId);
  const [componentId, setComponentId] = useState(existing ? String(existing.componentId) : '');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '0');

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        gradeId: Number(gradeId),
        componentId: Number(componentId),
        amount: Number(amount),
      };
      if (kind === 'allowance')
        return existing
          ? payrollApi.updateGradeAllowance(existing.id, payload)
          : payrollApi.createGradeAllowance(payload);
      return existing
        ? payrollApi.updateGradeDeduction(existing.id, payload)
        : payrollApi.createGradeDeduction(payload);
    },
    onSuccess: () => {
      toast.success('Grade component saved');
      qc.invalidateQueries({
        queryKey: [kind === 'allowance' ? 'grade-allowances' : 'grade-deductions'],
      });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={existing ? `Edit Grade ${kind}` : `Assign Grade ${kind}`}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!gradeId || !componentId || mut.isPending}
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
        <Field label={kind === 'allowance' ? 'Allowance' : 'Deduction'} required>
          <Select value={componentId} onChange={(e) => setComponentId(e.target.value)}>
            <option value="">Choose…</option>
            {items.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Default Amount (PKR)" required>
          <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

function GradeFundModal({
  existing,
  defaultGradeId,
  grades,
  funds,
  onClose,
}: {
  existing: GradeFundDto | null;
  defaultGradeId: string;
  grades: Array<{ id: number; name: string }>;
  funds: PayrollComponentDto[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [gradeId, setGradeId] = useState(existing ? String(existing.gradeId) : defaultGradeId);
  const [fundId, setFundId] = useState(existing ? String(existing.fundId) : '');
  const [empPct, setEmpPct] = useState(existing ? String(existing.employeeSharePercent) : '8.33');
  const [erPct, setErPct] = useState(existing ? String(existing.employerSharePercent) : '8.33');

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        gradeId: Number(gradeId),
        fundId: Number(fundId),
        employeeSharePercent: Number(empPct),
        employerSharePercent: Number(erPct),
      };
      return existing ? payrollApi.updateGradeFund(existing.id, payload) : payrollApi.createGradeFund(payload);
    },
    onSuccess: () => {
      toast.success('Grade fund saved');
      qc.invalidateQueries({ queryKey: ['grade-funds'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={existing ? 'Edit Grade Fund' : 'Assign Grade Fund'}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!gradeId || !fundId || mut.isPending}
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
        <Field label="Fund" required>
          <Select value={fundId} onChange={(e) => setFundId(e.target.value)}>
            <option value="">Choose fund…</option>
            {funds.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        </Field>
        <FormGrid cols={2}>
          <Field label="Employee %" required>
            <Input type="number" step="0.01" min={0} max={100} value={empPct} onChange={(e) => setEmpPct(e.target.value)} />
          </Field>
          <Field label="Employer %" required>
            <Input type="number" step="0.01" min={0} max={100} value={erPct} onChange={(e) => setErPct(e.target.value)} />
          </Field>
        </FormGrid>
      </FormGrid>
    </Modal>
  );
}

function MonthAdditionsTab() {
  const qc = useQueryClient();
  const now = new Date();
  const [kind, setKind] = useState<ComponentKind>('allowance');
  const [addOpen, setAddOpen] = useState(false);

  const list = usePagedList<{ employeeId: number | null; ym: string }>({
    employeeId: null,
    ym: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  });

  const [yStr, mStr] = list.filters.ym.split('-');
  const year = yStr ? Number(yStr) : undefined;
  const month = mStr ? Number(mStr) : undefined;

  const q = useQuery({
    queryKey: ['month-additions', kind, list.page, list.pageSize, list.filters],
    queryFn: () => {
      const params = {
        page: list.page,
        pageSize: list.pageSize,
        employeeId: list.filters.employeeId || undefined,
        year,
        month,
      };
      if (kind === 'allowance') return payrollApi.getMonthAllowances(params).then((r) => r.data!);
      if (kind === 'deduction') return payrollApi.getMonthDeductions(params).then((r) => r.data!);
      return payrollApi.getMonthFunds(params).then((r) => r.data!);
    },
  });

  const delMut = useMutation({
    mutationFn: (id: number) =>
      kind === 'allowance'
        ? payrollApi.deleteMonthAllowance(id)
        : kind === 'deduction'
        ? payrollApi.deleteMonthDeduction(id)
        : payrollApi.deleteMonthFund(id),
    onSuccess: () => {
      toast.success('Monthly addition removed');
      qc.invalidateQueries({ queryKey: ['month-additions'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const cols: Column<MonthAdditionDto>[] = [
    {
      key: 'emp',
      header: 'Employee',
      render: (r) => `${r.employeeCode} · ${r.employeeName}`,
    },
    { key: 'comp', header: 'Component', render: (r) => r.componentName },
    { key: 'month', header: 'Month', render: (r) => monthName(r.monthNumber, r.year) },
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => fmtMoneyExact(r.amount) },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          className="ui-icon-btn ui-icon-btn-danger"
          onClick={() => delMut.mutate(r.id)}
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card" style={{ padding: 16 }}>
        <FormGrid cols={3}>
          <Field label="Component Category">
            <Select value={kind} onChange={(e) => setKind(e.target.value as ComponentKind)}>
              <option value="allowance">Monthly Allowance Additions</option>
              <option value="deduction">Monthly Deduction Additions</option>
              <option value="fund">Monthly Fund Additions</option>
            </Select>
          </Field>
          <Field label="Month">
            <Input
              type="month"
              value={list.filters.ym}
              onChange={(e) => list.setFilter('ym', e.target.value)}
            />
          </Field>
          <Field label="Filter by Employee">
            <EmployeePicker
              value={list.filters.employeeId}
              onChange={(id) => list.setFilter('employeeId', id)}
            />
          </Field>
        </FormGrid>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setAddOpen(true)}
          style={{ padding: '9px 16px', fontSize: 14 }}
        >
          <Plus size={15} /> Add Monthly {kind === 'allowance' ? 'Allowance' : kind === 'deduction' ? 'Deduction' : 'Fund'}
        </button>
      </div>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable columns={cols} data={q.data?.items ?? []} rowKey={(r) => r.id} loading={q.isLoading} />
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

      {addOpen && (
        <AddMonthAdditionModal
          kind={kind}
          defaultEmployeeId={list.filters.employeeId}
          defaultYear={year ?? now.getFullYear()}
          defaultMonth={month ?? now.getMonth() + 1}
          onClose={() => setAddOpen(false)}
        />
      )}
    </div>
  );
}

function AddMonthAdditionModal({
  kind,
  defaultEmployeeId,
  defaultYear,
  defaultMonth,
  onClose,
}: {
  kind: ComponentKind;
  defaultEmployeeId: number | null;
  defaultYear: number;
  defaultMonth: number;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [employeeId, setEmployeeId] = useState<number | null>(defaultEmployeeId);
  const [componentId, setComponentId] = useState('');
  const [ym, setYm] = useState(`${defaultYear}-${String(defaultMonth).padStart(2, '0')}`);
  const [amount, setAmount] = useState('2000');

  const compQ = useQuery({
    queryKey: ['payroll-comp-all', kind],
    queryFn: () => {
      const p = { page: 1, pageSize: 100 };
      if (kind === 'allowance') return payrollApi.getAllowances(p).then((r) => r.data?.items ?? []);
      if (kind === 'deduction') return payrollApi.getDeductions(p).then((r) => r.data?.items ?? []);
      return payrollApi.getFunds(p).then((r) => r.data?.items ?? []);
    },
  });

  const mut = useMutation({
    mutationFn: () => {
      const [y, m] = ym.split('-').map(Number);
      const payload = {
        employeeId: employeeId!,
        componentId: Number(componentId),
        year: y!,
        month: m!,
        amount: Number(amount),
      };
      if (kind === 'allowance') return payrollApi.createMonthAllowance(payload);
      if (kind === 'deduction') return payrollApi.createMonthDeduction(payload);
      return payrollApi.createMonthFund(payload);
    },
    onSuccess: () => {
      toast.success('Monthly addition recorded');
      qc.invalidateQueries({ queryKey: ['month-additions'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Add One-Time Monthly ${kind}`}
      subtitle="Adds on top of grade/override amount for the selected month only"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!employeeId || !componentId || mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Save Addition'}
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
        <Field label="Component" required>
          <Select value={componentId} onChange={(e) => setComponentId(e.target.value)}>
            <option value="">Choose…</option>
            {(compQ.data ?? []).map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Month" required>
          <Input type="month" value={ym} onChange={(e) => setYm(e.target.value)} />
        </Field>
        <Field label="Amount (PKR)" required>
          <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
