import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2, Edit2, Eye, FileSpreadsheet, GitBranch, History, Loader2, Plus, Power, RefreshCw,
  Settings, Shield, Trash2, UserCog,
} from 'lucide-react';
import {
  PageHeader, StatCards, FilterBar, SearchInput, Select, DataTable, Modal, ConfirmDialog,
  Field, Input, Textarea, FormGrid, Badge, ErrorState, RequirePerm,
  type Column, type StatCardItem,
} from '@/components/ui';
import { usePermission } from '@/hooks/usePermission';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate } from '@/utils/format';
import { companyApi, type CompanyDto } from '@/services/companyApi';
import { departmentApi } from '@/services/departmentApi';
import { systemApi } from '@/services/systemApi';
import { userAdminApi } from '@/services/userAdminApi';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email').max(100),
  phone: z.string().trim().min(7, 'Enter a valid phone number').max(20),
  address: z.string().trim().min(1, 'Address is required').max(200),
  logoPath: z.string().trim().max(100).optional().or(z.literal('')),
  isActive: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

function initials(name: string) {
  return name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function CompanyAvatar({ company }: { company: CompanyDto }) {
  return (
    <div
      style={{
        width: 38, height: 38, borderRadius: 10, background: 'var(--color-apricot)', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13,
        color: 'var(--color-ink)', overflow: 'hidden',
      }}
    >
      {company.logoPath ? (
        <img
          src={company.logoPath}
          alt=""
          style={{ width: 28, height: 28, objectFit: 'contain' }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      ) : (
        initials(company.name)
      )}
    </div>
  );
}

function CompanyFormModal({
  open, company, onClose,
}: { open: boolean; company: CompanyDto | null; onClose: () => void }) {
  const qc = useQueryClient();
  const editing = !!company;
  const {
    register, handleSubmit, reset, formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', address: '', logoPath: '', isActive: true },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: company?.name ?? '',
        email: company?.email ?? '',
        phone: company?.phone ?? '',
        address: company?.address ?? '',
        logoPath: company?.logoPath ?? '',
        isActive: company?.isActive ?? true,
      });
    }
  }, [open, company, reset]);

  const mut = useMutation({
    mutationFn: (v: FormValues) => {
      const base = {
        name: v.name, email: v.email, phone: v.phone, address: v.address, logoPath: v.logoPath ?? '',
      };
      return editing
        ? companyApi.update(company!.id, { ...base, isActive: v.isActive })
        : companyApi.create(base);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['companies'] });
      toast.success(editing ? 'Company updated' : 'Company created');
      onClose();
    },
    onError: (e) => toast.error(apiError(e, 'Failed to save company')),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Company' : 'Add Company'}
      subtitle={editing ? `Company #${company!.id}` : 'Register a new company on the platform'}
      icon={<Building2 size={16} />}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} disabled={mut.isPending} style={{ padding: '8px 16px', fontSize: 14 }}>
            Cancel
          </button>
          <button type="button" className="btn-primary" disabled={mut.isPending} onClick={handleSubmit((v) => mut.mutate(v))} style={{ padding: '9px 18px', fontSize: 14 }}>
            {mut.isPending && <Loader2 size={14} className="animate-spin" />}
            {editing ? 'Save Changes' : 'Create Company'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit((v) => mut.mutate(v))} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Company Name" required error={errors.name?.message}>
          <Input {...register('name')} hasError={!!errors.name} placeholder="e.g. Acme Corporation" />
        </Field>
        <FormGrid cols={2}>
          <Field label="Email" required error={errors.email?.message}>
            <Input type="email" {...register('email')} hasError={!!errors.email} placeholder="info@acme.com" />
          </Field>
          <Field label="Phone" required error={errors.phone?.message}>
            <Input {...register('phone')} hasError={!!errors.phone} placeholder="+92 300 0000000" />
          </Field>
        </FormGrid>
        <Field label="Address" required error={errors.address?.message}>
          <Textarea {...register('address')} hasError={!!errors.address} rows={2} placeholder="Street, City, Country" />
        </Field>
        <Field label="Logo URL" error={errors.logoPath?.message} hint="Optional">
          <Input {...register('logoPath')} placeholder="https://example.com/logo.png" />
        </Field>
        {editing && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" {...register('isActive')} style={{ width: 18, height: 18 }} />
            Company is active
          </label>
        )}
        <button type="submit" style={{ display: 'none' }} />
      </form>
    </Modal>
  );
}

function CompanyViewModal({
  company, onClose, onEdit,
}: { company: CompanyDto | null; onClose: () => void; onEdit: (c: CompanyDto) => void }) {
  const navigate = useNavigate();
  const deptQ = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentApi.getAll().then((r) => r.data ?? []),
    enabled: !!company,
  });
  const depts = (deptQ.data ?? []).filter((d) => d.companyId === company?.id);

  return (
    <Modal
      open={!!company}
      onClose={onClose}
      title={company?.name ?? ''}
      subtitle={company ? `Company #${company.id}` : undefined}
      icon={<Building2 size={16} />}
      footer={
        company && (
          <>
            <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Close</button>
            <button type="button" className="btn-ghost" onClick={() => navigate('/departments')} style={{ padding: '8px 16px', fontSize: 14 }}>
              <GitBranch size={14} /> Manage Departments
            </button>
            <button type="button" className="btn-primary" onClick={() => onEdit(company)} style={{ padding: '9px 18px', fontSize: 14 }}>
              <Edit2 size={14} /> Edit Company
            </button>
          </>
        )
      }
    >
      {company && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <CompanyAvatar company={company} />
            <Badge variant={company.isActive ? 'success' : 'neutral'}>{company.isActive ? 'Active' : 'Inactive'}</Badge>
            {company.createdAt && <span style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>Registered {fmtDate(company.createdAt)}</span>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            <div className="card" style={{ padding: 14 }}>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{company.departmentCount ?? 0}</div>
              <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>Departments</div>
            </div>
            <div className="card" style={{ padding: 14 }}>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{company.employeeCount ?? 0}</div>
              <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>Active employees</div>
            </div>
          </div>
          {[
            ['Email', company.email],
            ['Phone', company.phone],
            ['Address', company.address],
            ['Logo URL', company.logoPath],
          ].map(([label, value]) => (
            <div key={label}>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(18,23,24,0.45)' }}>{label}</div>
              <div style={{ fontSize: 14, wordBreak: 'break-word' }}>{value || '—'}</div>
            </div>
          ))}
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(18,23,24,0.45)', marginBottom: 6 }}>
              Departments
            </div>
            {deptQ.isLoading ? (
              <span style={{ fontSize: 13 }}>Loading…</span>
            ) : depts.length === 0 ? (
              <span style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)' }}>No departments yet.</span>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {depts.map((d) => <Badge key={d.id} variant="info">{d.name}</Badge>)}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function AdminDashboardPage() {
  return (
    <RequirePerm perm="MasterData.Manage">
      <AdminDashboardContent />
    </RequirePerm>
  );
}

function AdminDashboardContent() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManageUsers = usePermission('Users.Manage');
  const canRoles = usePermission('Roles.Manage');
  const canAudit = usePermission('Audit.View');
  const canReports = usePermission('Reports.View');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CompanyDto | null>(null);
  const [viewTarget, setViewTarget] = useState<CompanyDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CompanyDto | null>(null);

  useEffect(() => {
    if (searchParams.get('action') === 'create') {
      setEditTarget(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const companiesQ = useQuery({
    queryKey: ['companies'],
    queryFn: () => companyApi.getAll().then((r) => r.data ?? []),
  });
  const deptQ = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentApi.getAll().then((r) => r.data ?? []),
  });
  const healthQ = useQuery({
    queryKey: ['system-health'],
    queryFn: () => systemApi.health().then((r) => r.data),
    retry: false,
  });
  const usersQ = useQuery({
    queryKey: ['admin-users-count'],
    queryFn: () => userAdminApi.getPaged({ page: 1, pageSize: 1 }).then((r) => r.data),
    enabled: canManageUsers,
    retry: false,
  });

  const companies = companiesQ.data ?? [];
  const activeCount = companies.filter((c) => c.isActive).length;
  const totalEmployees = companies.reduce((s, c) => s + (c.employeeCount ?? 0), 0);
  const totalDepts = deptQ.data?.length ?? companies.reduce((s, c) => s + (c.departmentCount ?? 0), 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies
      .filter((c) => (status === 'all' ? true : status === 'active' ? c.isActive : !c.isActive))
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          (c.email ?? '').toLowerCase().includes(q) ||
          (c.phone ?? '').toLowerCase().includes(q) ||
          (c.address ?? '').toLowerCase().includes(q)
      );
  }, [companies, search, status]);

  const toggleMut = useMutation({
    mutationFn: (c: CompanyDto) =>
      companyApi.update(c.id, {
        name: c.name, address: c.address, phone: c.phone, email: c.email, logoPath: c.logoPath,
        isActive: !c.isActive,
      }),
    onSuccess: (_r, c) => {
      qc.invalidateQueries({ queryKey: ['companies'] });
      toast.success(`${c.name} is now ${c.isActive ? 'inactive' : 'active'}`);
    },
    onError: (e) => toast.error(apiError(e, 'Failed to update status')),
  });

  const deleteMut = useMutation({
    mutationFn: (c: CompanyDto) => companyApi.remove(c.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['companies'] });
      toast.success('Company deleted');
      setDeleteTarget(null);
    },
    onError: (e) => {
      toast.error(apiError(e, 'Failed to delete company'));
      setDeleteTarget(null);
    },
  });

  const stats: StatCardItem[] = [
    { key: 'total', label: 'Total Companies', value: companies.length, active: status === 'all', onClick: () => setStatus('all') },
    { key: 'active', label: 'Active Companies', value: activeCount, active: status === 'active', onClick: () => setStatus('active') },
    { key: 'inactive', label: 'Inactive Companies', value: companies.length - activeCount, active: status === 'inactive', onClick: () => setStatus('inactive') },
    { key: 'depts', label: 'Departments', value: totalDepts, onClick: () => navigate('/departments') },
    { key: 'emps', label: 'Active Employees', value: totalEmployees, onClick: () => navigate('/employees') },
    {
      key: 'health',
      label: 'Platform Status',
      value: healthQ.data?.status ?? (healthQ.isError ? 'Unknown' : '…'),
      sub: [
        healthQ.data ? `Database ${healthQ.data.database ? 'online' : 'offline'}` : null,
        canManageUsers && usersQ.data ? `${usersQ.data.totalCount ?? 0} users` : null,
      ].filter(Boolean).join(' · ') || undefined,
      onClick: () => navigate('/settings'),
    },
  ];

  const openCreate = () => { setEditTarget(null); setFormOpen(true); };
  const openEdit = (c: CompanyDto) => { setViewTarget(null); setEditTarget(c); setFormOpen(true); };

  const actions = (c: CompanyDto) => (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      <button type="button" className="ui-icon-btn" title="View" aria-label="View" onClick={() => setViewTarget(c)}><Eye size={14} /></button>
      <button type="button" className="ui-icon-btn" title="Edit" aria-label="Edit" onClick={() => openEdit(c)}><Edit2 size={14} /></button>
      <button type="button" className="ui-icon-btn" title={c.isActive ? 'Deactivate' : 'Activate'} aria-label="Toggle status" disabled={toggleMut.isPending} onClick={() => toggleMut.mutate(c)}><Power size={14} /></button>
      <button type="button" className="ui-icon-btn" title="Delete" aria-label="Delete" style={{ color: '#dc2626' }} onClick={() => setDeleteTarget(c)}><Trash2 size={14} /></button>
    </div>
  );

  const columns: Column<CompanyDto>[] = [
    {
      key: 'company', header: 'Company',
      render: (c) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <CompanyAvatar company={c} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600 }}>{c.name}</div>
            <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>#{c.id}{c.createdAt ? ` · Created ${fmtDate(c.createdAt)}` : ''}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'contact', header: 'Contact',
      render: (c) => (
        <div style={{ fontSize: 13 }}>
          <div>{c.email || '—'}</div>
          <div style={{ color: 'rgba(18,23,24,0.55)' }}>{c.phone || '—'}</div>
        </div>
      ),
    },
    { key: 'address', header: 'Address', hideBelow: 'lg', render: (c) => <span style={{ fontSize: 13 }}>{c.address || '—'}</span> },
    {
      key: 'org', header: 'Organization',
      render: (c) => <span style={{ fontSize: 13 }}>{c.departmentCount ?? 0} depts · {c.employeeCount ?? 0} employees</span>,
    },
    { key: 'status', header: 'Status', render: (c) => <Badge variant={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge> },
    { key: 'actions', header: 'Actions', align: 'right', render: actions },
  ];

  return (
    <div className="ui-page">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Manage the companies using this platform"
        actions={
          <button type="button" className="btn-primary" onClick={openCreate} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Add Company
          </button>
        }
      />

      <StatCards items={stats} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Companies Using Platform</h3>
        <FilterBar>
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, email, phone or address…" />
          <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} style={{ maxWidth: 180 }}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <button type="button" className="btn-ghost" onClick={() => companiesQ.refetch()} style={{ padding: '8px 12px', fontSize: 13 }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </FilterBar>

        {companiesQ.isError ? (
          <ErrorState message={apiError(companiesQ.error, 'Failed to load companies')} onRetry={() => companiesQ.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(c) => c.id}
            loading={companiesQ.isLoading}
            emptyTitle={companies.length === 0 ? 'No companies yet' : 'No companies match your filters'}
            emptyDescription={companies.length === 0 ? 'Add the first company to get started.' : 'Try adjusting your search or status filter.'}
            emptyAction={companies.length === 0 ? (
              <button type="button" className="btn-primary" onClick={openCreate} style={{ padding: '9px 16px', fontSize: 14 }}><Plus size={14} /> Add Company</button>
            ) : undefined}
            mobileCard={(c) => (
              <div className="ui-mobile-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <CompanyAvatar company={c} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>#{c.id}</div>
                    </div>
                  </div>
                  <Badge variant={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
                <div style={{ fontSize: 13, marginTop: 10, display: 'flex', flexDirection: 'column', gap: 3, wordBreak: 'break-word' }}>
                  <span>{c.email || '—'}</span>
                  <span style={{ color: 'rgba(18,23,24,0.6)' }}>{c.phone || '—'}</span>
                  <span style={{ color: 'rgba(18,23,24,0.6)' }}>{c.address || '—'}</span>
                  <span style={{ fontWeight: 500 }}>{c.departmentCount ?? 0} depts · {c.employeeCount ?? 0} employees</span>
                </div>
                <div style={{ marginTop: 12 }}>{actions(c)}</div>
              </div>
            )}
          />
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Admin Controls</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 12 }}>
          {[
            { show: canManageUsers, to: '/users', icon: UserCog, title: 'User Accounts', desc: 'Create, suspend and reset users' },
            { show: canRoles, to: '/roles', icon: Shield, title: 'Roles & Permissions', desc: 'Control who can do what' },
            { show: true, to: '/departments', icon: GitBranch, title: 'Departments & Org', desc: 'Departments per company' },
            { show: canAudit, to: '/audit-logs', icon: History, title: 'Audit Trail', desc: 'Field-level change history' },
            { show: canReports, to: '/reports', icon: FileSpreadsheet, title: 'Reports Center', desc: 'Export payroll & HR reports' },
            { show: true, to: '/settings', icon: Settings, title: 'System Settings', desc: 'Defaults and demo sample data' },
          ].filter((x) => x.show).map(({ to, icon: Icon, title, desc }) => (
            <Link key={to} to={to} className="card" style={{ padding: 16, display: 'flex', gap: 12, alignItems: 'flex-start', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--color-linen)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={17} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{title}</div>
                <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>{desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <CompanyFormModal open={formOpen} company={editTarget} onClose={() => setFormOpen(false)} />
      <CompanyViewModal company={viewTarget} onClose={() => setViewTarget(null)} onEdit={openEdit} />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget)}
        busy={deleteMut.isPending}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        confirmLabel="Delete Company"
        message={
          (deleteTarget?.departmentCount ?? 0) > 0
            ? `This company still has ${deleteTarget?.departmentCount} department(s) assigned. They must be removed or reassigned before the company can be deleted.`
            : 'This will permanently remove the company. This action cannot be undone.'
        }
      />
    </div>
  );
}
