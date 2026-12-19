import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus, Search, Edit2, Trash2, X, GitBranch,
  Loader2, AlertTriangle, RefreshCw, Eye, Building2,
} from 'lucide-react';
import { departmentApi, type DepartmentDto } from '@/services/departmentApi';
import { companyApi } from '@/services/companyApi';

// ─── Schemas ──────────────────────────────────────────────────────────────────
const createSchema = z.object({
  name:     z.string().min(2, 'Name must be at least 2 characters'),
  companyId: z.coerce.number().min(1, 'Company is required'),
  parentId:  z.coerce.number().optional().nullable(),
});
const updateSchema = createSchema;

type CreateForm = z.infer<typeof createSchema>;
type UpdateForm = z.infer<typeof updateSchema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}
function hueFromName(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return `hsl(${((Math.abs(h) % 40) + 260)}, 50%, 88%)`;
}

// ─── Responsive CSS ───────────────────────────────────────────────────────────
const RESPONSIVE_CSS = `
  @keyframes spin    { to { transform: rotate(360deg); } }
  @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse   { 0%,100%{ opacity:.6 } 50%{ opacity:.3 } }

  .dept-page-header  { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .dept-search-wrap  { padding:12px 14px; display:flex; gap:10px; align-items:center; }
  .dept-search-inner { position:relative; flex:1 1 0; min-width:0; }
  .dept-skeleton     { height:70px; background:var(--color-paper); border-radius:var(--radius-cards); border:1px solid rgba(18,23,24,0.08); animation:pulse 1.5s ease-in-out infinite; }
  .dept-modal-box    { width:100%; max-width:480px; padding:0; overflow:hidden; animation:slideUp 0.18s ease; }

  .dept-row          { padding:13px 16px; display:flex; align-items:center; gap:12px; transition:border-color 0.15s; }
  .dept-row-avatar   { width:42px; height:42px; border-radius:var(--radius-lg); display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700; color:var(--color-ink); flex-shrink:0; }
  .dept-row-info     { flex:1; min-width:0; }
  .dept-row-name     { font-size:14px; font-weight:500; color:var(--color-ink); margin-bottom:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .dept-row-meta     { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .dept-company-chip { font-size:11px; background:var(--color-apricot); border-radius:var(--radius-tags); padding:1px 8px; color:var(--color-ink); white-space:nowrap; font-weight:500; }
  .dept-parent-chip  { font-size:11px; color:rgba(18,23,24,0.5); display:flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .dept-row-right    { display:flex; align-items:center; gap:6px; flex-shrink:0; }
  .dept-row-actions  { display:flex; gap:4px; }

  .dept-select {
    width:100%; padding:10px 13px; border-radius:var(--radius-lg);
    border:1px solid rgba(18,23,24,0.14); background:var(--color-paper);
    font-size:14px; color:var(--color-ink); outline:none;
    font-family:inherit; box-sizing:border-box; cursor:pointer;
  }
  .dept-select-err { border-color:#f87171 !important; }

  @media (max-width:480px) {
    .dept-row          { flex-wrap:wrap; padding:11px 13px; gap:9px; }
    .dept-row-right    { width:100%; justify-content:space-between; }
    .dept-modal-box    { max-width:calc(100vw - 32px) !important; }
    .dept-page-title   { font-size:21px !important; }
    .dept-add-btn      { font-size:13px !important; padding:9px 13px !important; }
    .dept-row-name     { white-space:normal; }
  }
`;

// ─── Shared pieces ────────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{msg}</p>;
}
function ApiErrBanner({ msg }: { msg: string }) {
  return (
    <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 'var(--radius-lg)', padding: '10px 13px', fontSize: 13, color: '#991b1b', display: 'flex', gap: 7, alignItems: 'flex-start' }}>
      <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 1 }} /> {msg}
    </div>
  );
}
const inp: React.CSSProperties = {
  width: '100%', padding: '10px 13px', borderRadius: 'var(--radius-lg)',
  border: '1px solid rgba(18,23,24,0.14)', background: 'var(--color-paper)',
  fontSize: 14, color: 'var(--color-ink)', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
};
const inpErr: React.CSSProperties = { ...inp, border: '1px solid #f87171' };

function FormLabel({ icon: Icon, text, required }: { icon?: React.ElementType; text: string; required?: boolean }) {
  return (
    <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
      {Icon && <Icon size={12} style={{ color: 'rgba(18,23,24,0.4)' }} />}
      {text}{required && <span style={{ color: '#dc2626' }}>*</span>}
    </label>
  );
}

// ─── Modal Shell ──────────────────────────────────────────────────────────────
function ModalShell({ title, onClose, busy, submitLabel, onSubmit, children }: {
  title: string; onClose: () => void; busy: boolean; submitLabel: string;
  onSubmit: (e: React.FormEvent) => void; children: React.ReactNode;
}) {
  return (
    <div className="dept-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, overflowY: 'auto' }}>
      <div className="card dept-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ width: 34, height: 34, background: 'var(--color-linen)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(18,23,24,0.08)' }}>
              <GitBranch size={16} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>{title}</h2>
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}>
            <X size={14} />
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '62vh', overflowY: 'auto' }}>
            {children}
          </div>
          <div style={{ padding: '14px 24px 20px', borderTop: '1px solid rgba(18,23,24,0.08)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} disabled={busy} className="btn-ghost" style={{ fontSize: 13, padding: '8px 15px' }}>Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary" style={{ fontSize: 13, padding: '8px 17px' }}>
              {busy ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />Saving…</> : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Shared form fields component ─────────────────────────────────────────────
function DeptFormFields({
  register, errors, watch, companies, departments, excludeId,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: any; errors: any; watch: any;
  companies: { id: number; name: string }[];
  departments: DepartmentDto[];
  excludeId?: number;
}) {
  const selectedCompanyId = Number(watch('companyId')) || 0;
  const parentOptions = departments.filter(
    (d) => d.companyId === selectedCompanyId && d.id !== excludeId
  );

  return (
    <>
      <div>
        <FormLabel icon={GitBranch} text="Department Name" required />
        <input {...register('name')} placeholder="e.g. Engineering" style={errors.name ? inpErr : inp} />
        <FieldError msg={errors.name?.message} />
      </div>

      <div>
        <FormLabel icon={Building2} text="Company" required />
        <select {...register('companyId')} className={`dept-select${errors.companyId ? ' dept-select-err' : ''}`}>
          <option value="">— Select company —</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <FieldError msg={errors.companyId?.message} />
      </div>

      <div>
        <FormLabel icon={GitBranch} text="Parent Department" />
        <select {...register('parentId')} className="dept-select" disabled={!selectedCompanyId}>
          <option value="">— None (top-level) —</option>
          {parentOptions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        {!selectedCompanyId && <p style={{ fontSize: 12, color: 'rgba(18,23,24,0.4)', marginTop: 4 }}>Select a company first to choose a parent department.</p>}
      </div>
    </>
  );
}

// ─── Create Modal ─────────────────────────────────────────────────────────────
function CreateModal({ onClose, departments }: { onClose: () => void; departments: DepartmentDto[] }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');

  const { data: companiesData } = useQuery({ queryKey: ['companies'], queryFn: () => companyApi.getAll().then((r) => r.data ?? []) });
  const companies = companiesData ?? [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch } = useForm<any>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', companyId: '', parentId: '' },
  });

  const mut = useMutation({
    mutationFn: (data: CreateForm) => departmentApi.create({
      name: data.name,
      companyId: Number(data.companyId),
      parentId: data.parentId ? Number(data.parentId) : undefined,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['departments'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to create department'),
  });

  const busy = isSubmitting || mut.isPending;

  return (
    <ModalShell title="Add Department" onClose={onClose} busy={busy} submitLabel="Create Department"
      onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <DeptFormFields register={register} errors={errors} watch={watch} companies={companies} departments={departments} />
    </ModalShell>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────
function EditModal({ dept, onClose, departments }: { dept: DepartmentDto; onClose: () => void; departments: DepartmentDto[] }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');

  const { data: companiesData } = useQuery({ queryKey: ['companies'], queryFn: () => companyApi.getAll().then((r) => r.data ?? []) });
  const companies = companiesData ?? [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch } = useForm<any>({
    resolver: zodResolver(updateSchema),
    defaultValues: { name: dept.name, companyId: dept.companyId, parentId: dept.parentId ?? '' },
  });

  const mut = useMutation({
    mutationFn: (data: UpdateForm) => departmentApi.update(dept.id, {
      name: data.name,
      companyId: Number(data.companyId),
      parentId: data.parentId ? Number(data.parentId) : undefined,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['departments'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to update department'),
  });

  const busy = isSubmitting || mut.isPending;

  return (
    <ModalShell title="Edit Department" onClose={onClose} busy={busy} submitLabel="Save Changes"
      onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <DeptFormFields register={register} errors={errors} watch={watch} companies={companies} departments={departments} excludeId={dept.id} />
    </ModalShell>
  );
}

// ─── View Modal ───────────────────────────────────────────────────────────────
function ViewModal({ dept, onClose, onEdit }: { dept: DepartmentDto; onClose: () => void; onEdit: () => void }) {
  const bg = hueFromName(dept.name);
  return (
    <div className="dept-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="card dept-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>Department Details</h2>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}><X size={14} /></button>
        </div>
        <div style={{ padding: '20px 24px' }}>
          <div style={{ background: bg, borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, color: 'var(--color-ink)', flexShrink: 0 }}>
              {initials(dept.name)}
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', wordBreak: 'break-word' }}>{dept.name}</h3>
              <span style={{ fontSize: 12, color: 'rgba(18,23,24,0.5)' }}>ID #{dept.id}</span>
            </div>
          </div>
          {[
            { icon: Building2,  label: 'Company',           value: dept.companyName || '—' },
            { icon: GitBranch,  label: 'Parent Department',  value: dept.parentName  || '— (Top-level)' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid rgba(18,23,24,0.06)' }}>
              <Icon size={14} style={{ color: 'rgba(18,23,24,0.35)', flexShrink: 0, marginTop: 1 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(18,23,24,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 14, color: 'var(--color-ink)', wordBreak: 'break-word' }}>{value}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '12px 24px 18px', borderTop: '1px solid rgba(18,23,24,0.08)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="btn-ghost" style={{ fontSize: 13, padding: '8px 14px' }}>Close</button>
          <button onClick={() => { onClose(); onEdit(); }} className="btn-primary" style={{ fontSize: 13, padding: '8px 14px' }}>
            <Edit2 size={13} /> Edit
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────
function DeleteModal({ dept, onClose }: { dept: DepartmentDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const del = useMutation({
    mutationFn: () => departmentApi.remove(dept.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['departments'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setErr(e?.response?.data?.message || 'Failed to delete department'),
  });
  return (
    <div className="dept-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="card" style={{ width: '100%', maxWidth: 360, padding: '26px 24px 22px' }}>
        <div style={{ width: 42, height: 42, background: '#fee2e2', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
          <AlertTriangle size={19} style={{ color: '#dc2626' }} />
        </div>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 6, wordBreak: 'break-word' }}>Delete "{dept.name}"?</h3>
        <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', lineHeight: 1.5 }}>This action is <strong>permanent</strong>. Departments with employees cannot be deleted.</p>
        {err && <div style={{ background: '#fee2e2', borderRadius: 'var(--radius-lg)', padding: '9px 12px', fontSize: 13, color: '#991b1b', marginTop: 10 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
          <button onClick={onClose} disabled={del.isPending} className="btn-ghost" style={{ fontSize: 13, padding: '8px 14px' }}>Cancel</button>
          <button onClick={() => del.mutate()} disabled={del.isPending}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 14px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 'var(--radius-buttons)', cursor: del.isPending ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 500, opacity: del.isPending ? 0.7 : 1 }}>
            {del.isPending ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />Deleting…</> : <><Trash2 size={13} />Delete</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────
function DeptRow({ dept, onView, onEdit, onDelete }: { dept: DepartmentDto; onView: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card dept-row"
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.18)')}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.08)')}>
      <div className="dept-row-avatar" style={{ background: hueFromName(dept.name) }}>{initials(dept.name)}</div>
      <div className="dept-row-info">
        <div className="dept-row-name">{dept.name}</div>
        <div className="dept-row-meta">
          {dept.companyName && <span className="dept-company-chip">{dept.companyName}</span>}
          {dept.parentName  && (
            <span className="dept-parent-chip">
              <GitBranch size={10} /> {dept.parentName}
            </span>
          )}
        </div>
      </div>
      <div className="dept-row-right">
        <div className="dept-row-actions">
          {([
            { icon: Eye,    cb: onView,   danger: false, title: 'View'   },
            { icon: Edit2,  cb: onEdit,   danger: false, title: 'Edit'   },
            { icon: Trash2, cb: onDelete, danger: true,  title: 'Delete' },
          ] as const).map(({ icon: Icon, cb, danger, title }) => (
            <button key={title} onClick={cb} title={title}
              style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: `1px solid ${danger ? 'rgba(220,38,38,0.2)' : 'rgba(18,23,24,0.12)'}`, background: 'transparent', cursor: 'pointer', color: danger ? '#dc2626' : 'rgba(18,23,24,0.5)' }}>
              <Icon size={13} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
type Modal =
  | { type: 'none' }
  | { type: 'create' }
  | { type: 'edit';   dept: DepartmentDto }
  | { type: 'view';   dept: DepartmentDto }
  | { type: 'delete'; dept: DepartmentDto };

export function DepartmentsPage() {
  const [search, setSearch] = useState('');
  const [modal, setModal]   = useState<Modal>({ type: 'none' });
  const close               = () => setModal({ type: 'none' });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['departments'],
    queryFn:  () => departmentApi.getAll().then((r) => r.data ?? []),
  });

  const departments = data ?? [];
  const list = departments.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    (d.companyName ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <style>{RESPONSIVE_CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Header */}
        <div className="dept-page-header">
          <div>
            <h1 className="dept-page-title" style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.2px', color: 'var(--color-ink)', marginBottom: 3 }}>Departments</h1>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.5)' }}>
              {isLoading ? 'Loading…' : `${departments.length} departments`}
            </p>
          </div>
          <button className="btn-primary dept-add-btn" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 14, padding: '10px 18px', whiteSpace: 'nowrap' }}>
            <Plus size={14} /> Add Department
          </button>
        </div>

        {/* Search */}
        <div className="card dept-search-wrap">
          <div className="dept-search-inner">
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(18,23,24,0.35)' }} />
            <input type="text" placeholder="Search by name or company…" value={search} onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)', fontSize: 14, color: 'var(--color-ink)', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
          </div>
          <button onClick={() => refetch()} title="Refresh" style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.45)', flexShrink: 0 }}>
            <RefreshCw size={13} />
          </button>
        </div>

        {/* Skeletons */}
        {isLoading && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{[1,2,3,4].map((i) => <div key={i} className="dept-skeleton" />)}</div>}

        {/* Error */}
        {isError && !isLoading && (
          <div className="card" style={{ padding: '36px 20px', textAlign: 'center' }}>
            <AlertTriangle size={32} style={{ color: '#f87171', margin: '0 auto 10px' }} />
            <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 14 }}>Failed to load departments</p>
            <button onClick={() => refetch()} className="btn-primary" style={{ fontSize: 13, padding: '8px 15px' }}><RefreshCw size={13} /> Retry</button>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && list.length === 0 && (
          <div className="card" style={{ padding: '56px 24px', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, background: 'var(--color-linen)', borderRadius: 'var(--radius-xl)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', border: '1px solid rgba(18,23,24,0.08)' }}>
              <GitBranch size={24} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
              {search ? 'No departments match your search' : 'No departments yet'}
            </h2>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.45)', maxWidth: 300, margin: '0 auto 18px' }}>
              {search ? 'Try a different search term.' : 'Create your first department to get started.'}
            </p>
            {!search && <button className="btn-primary" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 13 }}><Plus size={13} /> Add Department</button>}
          </div>
        )}

        {/* List */}
        {!isLoading && !isError && list.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {list.map((d) => (
              <DeptRow key={d.id} dept={d}
                onView={() => setModal({ type: 'view', dept: d })}
                onEdit={() => setModal({ type: 'edit', dept: d })}
                onDelete={() => setModal({ type: 'delete', dept: d })} />
            ))}
          </div>
        )}
      </div>

      {modal.type === 'create' && <CreateModal onClose={close} departments={departments} />}
      {modal.type === 'edit'   && <EditModal   dept={modal.dept} onClose={close} departments={departments} />}
      {modal.type === 'view'   && <ViewModal   dept={modal.dept} onClose={close} onEdit={() => setModal({ type: 'edit', dept: modal.dept })} />}
      {modal.type === 'delete' && <DeleteModal dept={modal.dept} onClose={close} />}
    </>
  );
}
