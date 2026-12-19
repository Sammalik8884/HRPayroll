import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus, Search, Edit2, Trash2, X, Layers, Loader2,
  ToggleLeft, ToggleRight, AlertTriangle, RefreshCw, Eye,
} from 'lucide-react';
import { sectionApi, type SectionDto } from '@/services/sectionApi';
import { departmentApi } from '@/services/departmentApi';

// ─── Schemas ──────────────────────────────────────────────────────────────────
const createSchema = z.object({
  name:         z.string().min(2, 'Name must be at least 2 characters'),
  departmentId: z.coerce.number().min(1, 'Department is required'),
  description:  z.string().default(''),
  isActive:     z.boolean().default(true),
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
  return `hsl(${((Math.abs(h) % 50) + 150)}, 55%, 87%)`;
}

// ─── Responsive CSS ───────────────────────────────────────────────────────────
const RESPONSIVE_CSS = `
  @keyframes spin    { to { transform: rotate(360deg); } }
  @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse   { 0%,100%{ opacity:.6 } 50%{ opacity:.3 } }

  .sect-page-header  { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .sect-search-wrap  { padding:12px 14px; display:flex; gap:10px; align-items:center; }
  .sect-search-inner { position:relative; flex:1 1 0; min-width:0; }
  .sect-skeleton     { height:70px; background:var(--color-paper); border-radius:var(--radius-cards); border:1px solid rgba(18,23,24,0.08); animation:pulse 1.5s ease-in-out infinite; }
  .sect-modal-box    { width:100%; max-width:480px; padding:0; overflow:hidden; animation:slideUp 0.18s ease; }

  .sect-stat-grid  { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
  .sect-stat-btn   { background:var(--color-paper); border:1px solid rgba(18,23,24,0.08); border-radius:var(--radius-cards); padding:12px 14px; text-align:left; cursor:pointer; transition:all 0.15s; }
  .sect-stat-btn.active { background:var(--color-honey); border-color:transparent; }
  .sect-stat-num   { font-size:20px; font-weight:500; color:var(--color-ink); letter-spacing:-0.1px; }
  .sect-stat-label { font-size:11px; color:rgba(18,23,24,0.5); margin-top:2px; }

  .sect-row          { padding:13px 18px; display:flex; align-items:center; gap:12px; transition:border-color 0.15s; }
  .sect-row-avatar   { width:42px; height:42px; border-radius:var(--radius-lg); display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700; color:var(--color-ink); flex-shrink:0; }
  .sect-row-info     { flex:1; min-width:0; }
  .sect-row-name     { font-size:14px; font-weight:500; color:var(--color-ink); margin-bottom:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .sect-row-meta     { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .sect-dept-chip    { font-size:11px; background:var(--color-apricot); border-radius:var(--radius-tags); padding:1px 8px; color:var(--color-ink); white-space:nowrap; font-weight:500; }
  .sect-row-desc     { font-size:12px; color:rgba(18,23,24,0.5); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:240px; }
  .sect-row-right    { display:flex; align-items:center; gap:8px; flex-shrink:0; }
  .sect-row-actions  { display:flex; gap:4px; }

  @media (max-width:480px) {
    .sect-row          { flex-wrap:wrap; padding:11px 13px; gap:9px; }
    .sect-row-right    { width:100%; justify-content:space-between; }
    .sect-modal-box    { max-width:100% !important; border-radius:var(--radius-xl) var(--radius-xl) 0 0 !important; }
    .sect-modal-wrap   { align-items:flex-end !important; }
    .sect-page-title   { font-size:21px !important; }
    .sect-add-btn      { font-size:13px !important; padding:9px 13px !important; }
    .sect-stat-grid    { gap:8px; }
    .sect-stat-btn     { padding:10px 10px !important; }
    .sect-stat-num     { font-size:17px !important; }
    .sect-row-name     { white-space:normal; }
    .sect-row-desc     { max-width:160px; }
  }
`;

// ─── Small shared pieces ──────────────────────────────────────────────────────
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
const inp = (hasErr = false): React.CSSProperties => ({
  width: '100%', padding: '10px 13px', borderRadius: 'var(--radius-lg)',
  border: hasErr ? '1px solid #f87171' : '1px solid rgba(18,23,24,0.14)',
  background: 'var(--color-paper)', fontSize: 14, color: 'var(--color-ink)',
  outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
});
const selectStyle = (hasErr = false): React.CSSProperties => ({
  ...inp(hasErr), cursor: 'pointer',
});

// ─── Department Select ─────────────────────────────────────────────────────────
function DeptSelect({ value, onChange, error }: {
  value: number | ''; onChange: (v: number) => void; error?: string;
}) {
  const { data: raw } = useQuery({
    queryKey: ['departments-for-sections'],
    queryFn: () => departmentApi.getAll().then((r) => r.data ?? []),
  });
  const deps = raw ?? [];
  return (
    <div>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} style={selectStyle(!!error)}>
        <option value="">— Select department —</option>
        {deps.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <FieldError msg={error} />
    </div>
  );
}

// ─── Modal Shell ──────────────────────────────────────────────────────────────
function ModalShell({ title, onClose, busy, submitLabel, onSubmit, children }: {
  title: string; onClose: () => void; busy: boolean; submitLabel: string;
  onSubmit: (e: React.FormEvent) => void; children: React.ReactNode;
}) {
  return (
    <div className="sect-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, overflowY: 'auto' }}>
      <div className="card sect-modal-box">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ width: 34, height: 34, background: 'var(--color-linen)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(18,23,24,0.08)' }}>
              <Layers size={15} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>{title}</h2>
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}>
            <X size={14} />
          </button>
        </div>
        {/* Body */}
        <form onSubmit={onSubmit}>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '62vh', overflowY: 'auto' }}>
            {children}
          </div>
          {/* Footer */}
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

// ─── Active Toggle Row ─────────────────────────────────────────────────────────
function ActiveToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)' }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)' }}>Active Status</div>
        <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.45)', marginTop: 2 }}>Inactive sections are hidden from dropdowns</div>
      </div>
      <button type="button" onClick={() => onChange(!value)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: value ? '#059669' : 'rgba(18,23,24,0.3)', display: 'flex', alignItems: 'center', padding: 4 }}>
        {value ? <ToggleRight size={30} /> : <ToggleLeft size={30} />}
      </button>
    </div>
  );
}

// ─── Create Modal ─────────────────────────────────────────────────────────────
function CreateModal({ onClose, sections }: { onClose: () => void; sections: SectionDto[] }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm<any>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', departmentId: '', description: '', isActive: true },
  });
  void sections; // available if needed
  const isActive = watch('isActive');

  const mut = useMutation({
    mutationFn: (d: CreateForm) => sectionApi.create({ name: d.name, departmentId: Number(d.departmentId), description: d.description, isActive: d.isActive }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sections'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to create section'),
  });

  const busy = isSubmitting || mut.isPending;
  return (
    <ModalShell title="Add Section" onClose={onClose} busy={busy} submitLabel="Create Section"
      onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'block', marginBottom: 6 }}>
          Section Name <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <input {...register('name')} placeholder="e.g. Accounts Payable" style={inp(!!errors.name)} />
        <FieldError msg={errors.name?.message as string} />
      </div>
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'block', marginBottom: 6 }}>
          Department <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <DeptSelect
          value={watch('departmentId') || ''}
          onChange={(v) => setValue('departmentId', v, { shouldValidate: true })}
          error={errors.departmentId?.message as string}
        />
      </div>
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'block', marginBottom: 6 }}>Description</label>
        <textarea {...register('description')} rows={3} placeholder="Optional description" style={{ ...inp(false), resize: 'vertical', minHeight: 70 }} />
      </div>
      <ActiveToggle value={isActive} onChange={(v) => setValue('isActive', v)} />
    </ModalShell>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────
function EditModal({ section, onClose }: { section: SectionDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm<any>({
    resolver: zodResolver(updateSchema),
    defaultValues: { name: section.name, departmentId: section.departmentId, description: section.description ?? '', isActive: section.isActive },
  });
  const isActive = watch('isActive');

  const mut = useMutation({
    mutationFn: (d: UpdateForm) => sectionApi.update(section.id, { name: d.name, departmentId: Number(d.departmentId), description: d.description, isActive: d.isActive }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sections'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to update section'),
  });

  const busy = isSubmitting || mut.isPending;
  return (
    <ModalShell title="Edit Section" onClose={onClose} busy={busy} submitLabel="Save Changes"
      onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'block', marginBottom: 6 }}>
          Section Name <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <input {...register('name')} placeholder="e.g. Accounts Payable" style={inp(!!errors.name)} />
        <FieldError msg={errors.name?.message as string} />
      </div>
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'block', marginBottom: 6 }}>
          Department <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <DeptSelect
          value={watch('departmentId') || ''}
          onChange={(v) => setValue('departmentId', v, { shouldValidate: true })}
          error={errors.departmentId?.message as string}
        />
      </div>
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'block', marginBottom: 6 }}>Description</label>
        <textarea {...register('description')} rows={3} placeholder="Optional description" style={{ ...inp(false), resize: 'vertical', minHeight: 70 }} />
      </div>
      <ActiveToggle value={isActive} onChange={(v) => setValue('isActive', v)} />
    </ModalShell>
  );
}

// ─── View Modal ───────────────────────────────────────────────────────────────
function ViewModal({ section, onClose, onEdit }: { section: SectionDto; onClose: () => void; onEdit: () => void }) {
  const bg = hueFromName(section.name);
  return (
    <div className="sect-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="card sect-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>Section Details</h2>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}><X size={14} /></button>
        </div>
        <div style={{ padding: '20px 24px' }}>
          <div style={{ background: bg, borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, color: 'var(--color-ink)', flexShrink: 0 }}>
              {initials(section.name)}
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', wordBreak: 'break-word' }}>{section.name}</h3>
              <span className={section.isActive ? 'badge-success' : 'badge-neutral'} style={{ marginTop: 4, display: 'inline-block' }}>
                {section.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          {[
            { label: 'Department',   value: section.departmentName || '—' },
            { label: 'Description',  value: section.description    || '—' },
          ].map(({ label, value }) => (
            <div key={label} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid rgba(18,23,24,0.06)' }}>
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
function DeleteModal({ section, onClose }: { section: SectionDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const del = useMutation({
    mutationFn: () => sectionApi.remove(section.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sections'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setErr(e?.response?.data?.message || 'Failed to delete section'),
  });
  return (
    <div className="sect-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="card" style={{ width: '100%', maxWidth: 360, padding: '26px 24px 22px' }}>
        <div style={{ width: 42, height: 42, background: '#fee2e2', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
          <AlertTriangle size={19} style={{ color: '#dc2626' }} />
        </div>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 6, wordBreak: 'break-word' }}>Delete "{section.name}"?</h3>
        <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', lineHeight: 1.5 }}>This action is <strong>permanent</strong> and cannot be undone.</p>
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

// ─── Section Row ──────────────────────────────────────────────────────────────
function SectionRow({ section, onView, onEdit, onDelete }: { section: SectionDto; onView: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card sect-row"
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.18)')}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.08)')}>
      <div className="sect-row-avatar" style={{ background: hueFromName(section.name) }}>{initials(section.name)}</div>
      <div className="sect-row-info">
        <div className="sect-row-name">{section.name}</div>
        <div className="sect-row-meta">
          {section.departmentName && <span className="sect-dept-chip">{section.departmentName}</span>}
          {section.description    && <span className="sect-row-desc">{section.description}</span>}
        </div>
      </div>
      <div className="sect-row-right">
        <span className={section.isActive ? 'badge-success' : 'badge-neutral'} style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
          {section.isActive ? 'Active' : 'Inactive'}
        </span>
        <div className="sect-row-actions">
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
  | { type: 'edit';   section: SectionDto }
  | { type: 'view';   section: SectionDto }
  | { type: 'delete'; section: SectionDto };

export function SectionsPage() {
  const [search, setSearch]             = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');
  const [modal, setModal]               = useState<Modal>({ type: 'none' });
  const close                           = () => setModal({ type: 'none' });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sections'],
    queryFn:  () => sectionApi.getAll().then((r) => r.data ?? []),
  });

  const sections = data ?? [];
  const filtered = useMemo(() => {
    return sections
      .filter((s) => filterActive === 'all' ? true : filterActive === 'active' ? s.isActive : !s.isActive)
      .filter((s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.departmentName ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (s.description ?? '').toLowerCase().includes(search.toLowerCase())
      );
  }, [sections, filterActive, search]);

  const total    = sections.length;
  const active   = sections.filter((s) => s.isActive).length;
  const inactive = total - active;

  return (
    <>
      <style>{RESPONSIVE_CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Header */}
        <div className="sect-page-header">
          <div>
            <h1 className="sect-page-title" style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.2px', color: 'var(--color-ink)', marginBottom: 3 }}>Sections</h1>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.5)' }}>
              {isLoading ? 'Loading…' : `${total} sections · ${active} active`}
            </p>
          </div>
          <button className="btn-primary sect-add-btn" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 14, padding: '10px 18px', whiteSpace: 'nowrap' }}>
            <Plus size={14} /> Add Section
          </button>
        </div>

        {/* Stat tabs */}
        {!isLoading && !isError && total > 0 && (
          <div className="sect-stat-grid">
            {([
              { key: 'all'      as const, label: 'Total',    value: total    },
              { key: 'active'   as const, label: 'Active',   value: active   },
              { key: 'inactive' as const, label: 'Inactive', value: inactive },
            ]).map((s) => (
              <button key={s.key} className={`sect-stat-btn${filterActive === s.key ? ' active' : ''}`} onClick={() => setFilterActive(s.key)}>
                <div className="sect-stat-num">{s.value}</div>
                <div className="sect-stat-label">{s.label}</div>
              </button>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="card sect-search-wrap">
          <div className="sect-search-inner">
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(18,23,24,0.35)' }} />
            <input type="text" placeholder="Search by name, department or description…" value={search} onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)', fontSize: 14, color: 'var(--color-ink)', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
          </div>
          <button onClick={() => refetch()} title="Refresh" style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.45)', flexShrink: 0 }}>
            <RefreshCw size={13} />
          </button>
        </div>

        {/* Skeletons */}
        {isLoading && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{[1,2,3,4].map((i) => <div key={i} className="sect-skeleton" />)}</div>}

        {/* Error */}
        {isError && !isLoading && (
          <div className="card" style={{ padding: '36px 20px', textAlign: 'center' }}>
            <AlertTriangle size={30} style={{ color: '#f87171', margin: '0 auto 10px' }} />
            <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 14 }}>Failed to load sections</p>
            <button onClick={() => refetch()} className="btn-primary" style={{ fontSize: 13, padding: '8px 15px' }}><RefreshCw size={13} /> Retry</button>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="card" style={{ padding: '56px 24px', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, background: 'var(--color-linen)', borderRadius: 'var(--radius-xl)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', border: '1px solid rgba(18,23,24,0.08)' }}>
              <Layers size={24} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
              {search || filterActive !== 'all' ? 'No sections match your search' : 'No sections yet'}
            </h2>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.45)', maxWidth: 300, margin: '0 auto 18px' }}>
              {search || filterActive !== 'all' ? 'Try adjusting your filters or search term.' : 'Create your first section to get started.'}
            </p>
            {!search && filterActive === 'all' && (
              <button className="btn-primary" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 13 }}><Plus size={13} /> Add Section</button>
            )}
          </div>
        )}

        {/* List */}
        {!isLoading && !isError && filtered.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filtered.map((s) => (
              <SectionRow key={s.id} section={s}
                onView={() => setModal({ type: 'view', section: s })}
                onEdit={() => setModal({ type: 'edit', section: s })}
                onDelete={() => setModal({ type: 'delete', section: s })} />
            ))}
          </div>
        )}
      </div>

      {modal.type === 'create' && <CreateModal onClose={close} sections={sections} />}
      {modal.type === 'edit'   && <EditModal   section={modal.section} onClose={close} />}
      {modal.type === 'view'   && <ViewModal   section={modal.section} onClose={close} onEdit={() => setModal({ type: 'edit', section: modal.section })} />}
      {modal.type === 'delete' && <DeleteModal section={modal.section} onClose={close} />}
    </>
  );
}
