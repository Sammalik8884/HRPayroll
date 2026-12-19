import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus, Search, Edit2, Trash2, X, BarChart3, Loader2,
  ToggleLeft, ToggleRight, AlertTriangle, RefreshCw, Eye, FileText, Hash,
} from 'lucide-react';
import { gradeApi, type GradeDto } from '@/services/gradeApi';

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const createSchema = z.object({
  name:        z.string().min(2, 'Name must be at least 2 characters'),
  code:        z.string().min(1, 'Code is required'),
  description: z.string().default(''),
  isActive:    z.boolean().default(true),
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
  return `hsl(${((Math.abs(h) % 40) + 30)}, 60%, 88%)`;
}

// ─── Responsive styles injected once ─────────────────────────────────────────

const RESPONSIVE_CSS = `
  @keyframes spin    { to { transform: rotate(360deg); } }
  @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse   { 0%,100%{ opacity:.6 } 50%{ opacity:.3 } }

  /* ── Row card ── */
  .grade-row {
    padding: 14px 18px;
    display: flex;
    align-items: center;
    gap: 12px;
    transition: border-color 0.15s;
  }
  .grade-row-avatar {
    width: 42px; height: 42px;
    border-radius: var(--radius-lg);
    display: flex; align-items: center; justify-content: center;
    font-size: 14px; font-weight: 700; color: var(--color-ink);
    flex-shrink: 0;
  }
  .grade-row-info { flex: 1; min-width: 0; }
  .grade-row-name { font-size: 14px; font-weight: 500; color: var(--color-ink); margin-bottom: 3px; }
  .grade-row-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .grade-code-chip {
    font-family: monospace;
    font-size: 11px;
    background: rgba(18,23,24,0.07);
    border-radius: 4px;
    padding: 1px 6px;
    color: rgba(18,23,24,0.7);
    white-space: nowrap;
  }
  .grade-row-desc { font-size: 12px; color: rgba(18,23,24,0.5); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 260px; }
  .grade-row-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
  .grade-row-actions { display: flex; gap: 4px; }

  /* ── Stat tabs ── */
  .grade-stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }

  /* ── Modal ── */
  .grade-modal-box { width: 100%; max-width: 480px; padding: 0; overflow: hidden; animation: slideUp 0.18s ease; }

  /* ── Page header ── */
  .grade-page-header { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 12px; }

  /* ── Search bar ── */
  .grade-search-wrap { padding: 12px 14px; display: flex; gap: 10px; align-items: center; }
  .grade-search-inner { position: relative; flex: 1 1 0; min-width: 0; }

  /* ── Skeletons ── */
  .grade-skeleton { height: 70px; background: var(--color-paper); border-radius: var(--radius-cards); border: 1px solid rgba(18,23,24,0.08); animation: pulse 1.5s ease-in-out infinite; }

  /* ── Two-column form grid ── */
  .grade-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

  /* Small screens ≤ 480px */
  @media (max-width: 480px) {
    .grade-row { flex-wrap: wrap; padding: 12px 14px; gap: 10px; }
    .grade-row-right { width: 100%; justify-content: space-between; }
    .grade-row-desc { max-width: 180px; }
    .grade-modal-box { max-width: 100% !important; border-radius: var(--radius-xl) var(--radius-xl) 0 0 !important; }
    .grade-modal-wrap { align-items: flex-end !important; }
    .grade-stat-grid { gap: 8px; }
    .grade-stat-btn  { padding: 10px 10px !important; }
    .grade-stat-num  { font-size: 18px !important; }
    .grade-page-title { font-size: 22px !important; }
    .grade-add-btn   { font-size: 13px !important; padding: 9px 14px !important; }
    .grade-form-row  { grid-template-columns: 1fr; gap: 16px; }
  }
`;

// ─── Shared small components ──────────────────────────────────────────────────

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{msg}</p>;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function errMsg(e: any): string | undefined {
  if (!e) return undefined;
  if (typeof e === 'string') return e;
  if (typeof e?.message === 'string') return e.message;
  return undefined;
}

function FormField({
  label, required, icon: Icon, error, children,
}: {
  label: string; required?: boolean; icon?: React.ElementType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error?: any; children: React.ReactNode;
}) {
  return (
    <div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
        {Icon && <Icon size={13} style={{ color: 'rgba(18,23,24,0.4)' }} />}
        {label}{required && <span style={{ color: '#dc2626' }}>*</span>}
      </label>
      {children}
      <FieldError msg={errMsg(error)} />
    </div>
  );
}

const inp = (hasError = false): React.CSSProperties => ({
  width: '100%', padding: '10px 13px', borderRadius: 'var(--radius-lg)',
  border: hasError ? '1px solid #f87171' : '1px solid rgba(18,23,24,0.14)',
  background: 'var(--color-paper)', fontSize: 14, color: 'var(--color-ink)',
  outline: 'none', transition: 'border-color 0.15s', fontFamily: 'inherit',
  boxSizing: 'border-box',
});

function ApiError({ msg }: { msg: string }) {
  return (
    <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 'var(--radius-lg)', padding: '11px 14px', fontSize: 13, color: '#991b1b', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
      {msg}
    </div>
  );
}

// ─── Modal Shell ─────────────────────────────────────────────────────────────

function ModalShell({
  title, onClose, busy, submitLabel, onSubmit, children,
}: {
  title: string; onClose: () => void; busy: boolean; submitLabel: string;
  onSubmit: (e: React.FormEvent) => void; children: React.ReactNode;
}) {
  return (
    <div
      className="grade-modal-wrap"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, overflowY: 'auto' }}
    >
      <div className="card grade-modal-box">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, background: 'var(--color-honey)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <BarChart3 size={16} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', letterSpacing: '-0.1px' }}>{title}</h2>
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)', flexShrink: 0 }}>
            <X size={14} />
          </button>
        </div>
        {/* Body */}
        <form onSubmit={onSubmit}>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '60vh', overflowY: 'auto' }}>
            {children}
          </div>
          {/* Footer */}
          <div style={{ padding: '14px 24px 20px', borderTop: '1px solid rgba(18,23,24,0.08)', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} disabled={busy} className="btn-ghost" style={{ fontSize: 14, padding: '9px 16px' }}>Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary" style={{ fontSize: 14, padding: '9px 18px' }}>
              {busy ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />Saving…</> : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Create Modal ─────────────────────────────────────────────────────────────

function CreateModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<any>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', code: '', description: '', isActive: true },
  });

  const mut = useMutation({
    mutationFn: gradeApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['grades'] }); onSuccess(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to create grade'),
  });

  const onSubmit = (data: CreateForm) => { setApiErr(''); mut.mutate(data); };
  const busy = isSubmitting || mut.isPending;

  return (
    <ModalShell title="Add Grade" onClose={onClose} busy={busy} submitLabel="Create Grade" onSubmit={handleSubmit(onSubmit)}>
      {apiErr && <ApiError msg={apiErr} />}
      <div className="grade-form-row">
        <FormField label="Grade Name" required icon={BarChart3} error={errors.name?.message}>
          <input {...register('name')} placeholder="e.g. Grade A" style={inp(!!errors.name)} />
        </FormField>
        <FormField label="Code" required icon={Hash} error={errors.code?.message}>
          <input {...register('code')} placeholder="e.g. GR-A" style={inp(!!errors.code)} />
        </FormField>
      </div>
      <FormField label="Description" icon={FileText} error={errors.description?.message}>
        <textarea {...register('description')} placeholder="Brief description (optional)" rows={3} style={{ ...inp(!!errors.description), resize: 'vertical', minHeight: 72 }} />
      </FormField>
    </ModalShell>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

function EditModal({ grade, onClose, onSuccess }: { grade: GradeDto; onClose: () => void; onSuccess: () => void }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm<any>({
    resolver: zodResolver(updateSchema),
    defaultValues: { name: grade.name, code: grade.code, description: grade.description, isActive: grade.isActive },
  });

  const isActive = watch('isActive');

  const mut = useMutation({
    mutationFn: (dto: UpdateForm) => gradeApi.update(grade.id, dto),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['grades'] }); onSuccess(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to update grade'),
  });

  const onSubmit = (data: UpdateForm) => { setApiErr(''); mut.mutate(data); };
  const busy = isSubmitting || mut.isPending;

  return (
    <ModalShell title="Edit Grade" onClose={onClose} busy={busy} submitLabel="Save Changes" onSubmit={handleSubmit(onSubmit)}>
      {apiErr && <ApiError msg={apiErr} />}
      <div className="grade-form-row">
        <FormField label="Grade Name" required icon={BarChart3} error={errors.name?.message}>
          <input {...register('name')} placeholder="e.g. Grade A" style={inp(!!errors.name)} />
        </FormField>
        <FormField label="Code" required icon={Hash} error={errors.code?.message}>
          <input {...register('code')} placeholder="e.g. GR-A" style={inp(!!errors.code)} />
        </FormField>
      </div>
      <FormField label="Description" icon={FileText} error={errors.description?.message}>
        <textarea {...register('description')} placeholder="Brief description (optional)" rows={3} style={{ ...inp(!!errors.description), resize: 'vertical', minHeight: 72 }} />
      </FormField>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)' }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)' }}>Active Status</div>
          <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.45)', marginTop: 2 }}>Inactive grades are hidden from dropdowns</div>
        </div>
        <button type="button" onClick={() => setValue('isActive', !isActive)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: isActive ? '#059669' : 'rgba(18,23,24,0.3)', display: 'flex', alignItems: 'center', padding: 4 }}>
          {isActive ? <ToggleRight size={30} /> : <ToggleLeft size={30} />}
        </button>
      </div>
    </ModalShell>
  );
}

// ─── View Modal ───────────────────────────────────────────────────────────────

function ViewModal({ id, onClose, onEdit }: { id: number; onClose: () => void; onEdit: () => void }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['grade', id],
    queryFn: () => gradeApi.getById(id).then((r) => r.data),
  });
  const g = data;

  return (
    <div
      className="grade-modal-wrap"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div className="card grade-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>Grade Details</h2>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}>
            <X size={14} />
          </button>
        </div>
        <div style={{ padding: '20px 24px' }}>
          {isLoading && <div style={{ textAlign: 'center', padding: '32px 0' }}><Loader2 size={24} style={{ color: 'rgba(18,23,24,0.25)', animation: 'spin 1s linear infinite', margin: '0 auto' }} /></div>}
          {isError && <p style={{ color: '#dc2626', fontSize: 14 }}>Failed to load grade details.</p>}
          {g && (
            <div>
              <div style={{ background: hueFromName(g.name), borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, color: 'var(--color-ink)', flexShrink: 0 }}>
                  {initials(g.name)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', wordBreak: 'break-word' }}>{g.name}</h3>
                  <span className={g.isActive ? 'badge-success' : 'badge-neutral'} style={{ marginTop: 4, display: 'inline-block' }}>
                    {g.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
              {[
                { icon: BarChart3, label: 'Grade ID',    value: `#${g.id}` },
                { icon: Hash,      label: 'Code',        value: g.code || '—' },
                { icon: FileText,  label: 'Description', value: g.description || '—' },
                { icon: BarChart3, label: 'Created By',  value: g.createdBy || '—' },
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
          )}
        </div>
        {g && (
          <div style={{ padding: '12px 24px 18px', borderTop: '1px solid rgba(18,23,24,0.08)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button onClick={onClose} className="btn-ghost" style={{ fontSize: 13, padding: '8px 14px' }}>Close</button>
            <button onClick={() => { onClose(); onEdit(); }} className="btn-primary" style={{ fontSize: 13, padding: '8px 14px' }}>
              <Edit2 size={13} /> Edit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────

function DeleteModal({ grade, onClose, onDeleted }: { grade: GradeDto; onClose: () => void; onDeleted: () => void }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');

  const del = useMutation({
    mutationFn: () => gradeApi.remove(grade.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['grades'] }); onDeleted(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setErr(e?.response?.data?.message || 'Failed to delete grade'),
  });

  return (
    <div
      className="grade-modal-wrap"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 360, padding: '26px 24px 22px' }}>
        <div style={{ width: 42, height: 42, background: '#fee2e2', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
          <AlertTriangle size={19} style={{ color: '#dc2626' }} />
        </div>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 7, wordBreak: 'break-word' }}>Delete "{grade.name}"?</h3>
        <p style={{ fontSize: 14, color: 'rgba(18,23,24,0.55)', lineHeight: 1.5 }}>
          This action is <strong>permanent</strong> and cannot be undone.
        </p>
        {err && <div style={{ background: '#fee2e2', borderRadius: 'var(--radius-lg)', padding: '10px 12px', fontSize: 13, color: '#991b1b', marginTop: 12 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
          <button onClick={onClose} disabled={del.isPending} className="btn-ghost" style={{ fontSize: 14, padding: '9px 16px' }}>Cancel</button>
          <button onClick={() => del.mutate()} disabled={del.isPending} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 'var(--radius-buttons)', cursor: del.isPending ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 500, opacity: del.isPending ? 0.7 : 1 }}>
            {del.isPending ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />Deleting…</> : <><Trash2 size={14} />Delete</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Grade Row ────────────────────────────────────────────────────────────────

function GradeRow({ grade, onView, onEdit, onDelete }: { grade: GradeDto; onView: () => void; onEdit: () => void; onDelete: () => void }) {
  const bg = hueFromName(grade.name);
  return (
    <div
      className="card grade-row"
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.18)')}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.08)')}
    >
      {/* Avatar */}
      <div className="grade-row-avatar" style={{ background: bg }}>
        {initials(grade.name)}
      </div>

      {/* Name + meta */}
      <div className="grade-row-info">
        <div className="grade-row-name">{grade.name}</div>
        <div className="grade-row-meta">
          {grade.code && <span className="grade-code-chip">{grade.code}</span>}
          {grade.description && <span className="grade-row-desc">{grade.description}</span>}
        </div>
      </div>

      {/* Badge + actions — wraps below on mobile */}
      <div className="grade-row-right">
        <span className={grade.isActive ? 'badge-success' : 'badge-neutral'} style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
          {grade.isActive ? 'Active' : 'Inactive'}
        </span>
        <div className="grade-row-actions">
          {([
            { icon: Eye,    cb: onView,   danger: false, title: 'View'   },
            { icon: Edit2,  cb: onEdit,   danger: false, title: 'Edit'   },
            { icon: Trash2, cb: onDelete, danger: true,  title: 'Delete' },
          ] as const).map(({ icon: Icon, cb, danger, title }) => (
            <button
              key={title} onClick={cb} title={title}
              style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: `1px solid ${danger ? 'rgba(220,38,38,0.2)' : 'rgba(18,23,24,0.12)'}`, background: 'transparent', cursor: 'pointer', color: danger ? '#dc2626' : 'rgba(18,23,24,0.5)' }}
            >
              <Icon size={13} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type ModalState =
  | { type: 'none' }
  | { type: 'create' }
  | { type: 'edit';   grade: GradeDto }
  | { type: 'view';   id: number }
  | { type: 'delete'; grade: GradeDto };

export function GradesPage() {
  const [search, setSearch]             = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');
  const [modal, setModal]               = useState<ModalState>({ type: 'none' });
  const closeModal                      = () => setModal({ type: 'none' });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['grades'],
    queryFn: () => gradeApi.getAll().then((r) => r.data ?? []),
  });

  const grades = (data ?? [])
    .filter((g) => filterActive === 'all' ? true : filterActive === 'active' ? g.isActive : !g.isActive)
    .filter((g) =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      (g.code ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (g.description ?? '').toLowerCase().includes(search.toLowerCase())
    );

  const total         = data?.length ?? 0;
  const activeCount   = data?.filter((g) => g.isActive).length ?? 0;
  const inactiveCount = total - activeCount;

  return (
    <>
      <style>{RESPONSIVE_CSS}</style>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ── Page header ── */}
        <div className="grade-page-header">
          <div>
            <h1 className="grade-page-title" style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.2px', color: 'var(--color-ink)', marginBottom: 3 }}>Grades</h1>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.5)' }}>
              {isLoading ? 'Loading…' : `${total} grades · ${activeCount} active`}
            </p>
          </div>
          <button className="btn-primary grade-add-btn" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 14, padding: '10px 18px', whiteSpace: 'nowrap' }}>
            <Plus size={14} /> Add Grade
          </button>
        </div>

        {/* ── Stat filter tabs ── */}
        {!isLoading && !isError && total > 0 && (
          <div className="grade-stat-grid">
            {([
              { label: 'Total',    value: total,         key: 'all'      as const },
              { label: 'Active',   value: activeCount,   key: 'active'   as const },
              { label: 'Inactive', value: inactiveCount, key: 'inactive' as const },
            ] as const).map((s) => (
              <button
                key={s.key}
                className="grade-stat-btn"
                onClick={() => setFilterActive(s.key)}
                style={{ background: filterActive === s.key ? 'var(--color-honey)' : 'var(--color-paper)', border: `1px solid ${filterActive === s.key ? 'transparent' : 'rgba(18,23,24,0.08)'}`, borderRadius: 'var(--radius-cards)', padding: '12px 14px', textAlign: 'left', cursor: 'pointer', transition: 'all 0.15s' }}
              >
                <div className="grade-stat-num" style={{ fontSize: 20, fontWeight: 500, color: 'var(--color-ink)', letterSpacing: '-0.1px' }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'rgba(18,23,24,0.5)', marginTop: 2 }}>{s.label}</div>
              </button>
            ))}
          </div>
        )}

        {/* ── Search bar ── */}
        <div className="card grade-search-wrap">
          <div className="grade-search-inner">
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(18,23,24,0.35)' }} />
            <input
              type="text"
              placeholder="Search by name, code or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px 8px 32px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)', fontSize: 14, color: 'var(--color-ink)', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
            />
          </div>
          <button onClick={() => refetch()} title="Refresh" style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.45)', flexShrink: 0 }}>
            <RefreshCw size={14} />
          </button>
        </div>

        {/* ── Skeletons ── */}
        {isLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[1, 2, 3, 4].map((i) => <div key={i} className="grade-skeleton" />)}
          </div>
        )}

        {/* ── Error ── */}
        {isError && !isLoading && (
          <div className="card" style={{ padding: '36px 20px', textAlign: 'center' }}>
            <AlertTriangle size={32} style={{ color: '#f87171', margin: '0 auto 10px' }} />
            <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 4 }}>Failed to load grades</p>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.45)', marginBottom: 16 }}>Check your connection and try again.</p>
            <button onClick={() => refetch()} className="btn-primary" style={{ fontSize: 13, padding: '9px 16px' }}><RefreshCw size={13} /> Retry</button>
          </div>
        )}

        {/* ── Empty state ── */}
        {!isLoading && !isError && grades.length === 0 && (
          <div className="card" style={{ padding: '56px 24px', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, background: 'var(--color-honey)', borderRadius: 'var(--radius-xl)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <BarChart3 size={24} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
              {search || filterActive !== 'all' ? 'No grades match your search' : 'No grades yet'}
            </h2>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.45)', maxWidth: 300, margin: '0 auto 20px' }}>
              {search || filterActive !== 'all' ? 'Try adjusting your filters or search term.' : 'Create your first grade to get started.'}
            </p>
            {!search && filterActive === 'all' && (
              <button className="btn-primary" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 14 }}>
                <Plus size={14} /> Add Grade
              </button>
            )}
          </div>
        )}

        {/* ── List ── */}
        {!isLoading && !isError && grades.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {grades.map((g) => (
              <GradeRow
                key={g.id}
                grade={g}
                onView={()   => setModal({ type: 'view',   id: g.id })}
                onEdit={()   => setModal({ type: 'edit',   grade: g })}
                onDelete={() => setModal({ type: 'delete', grade: g })}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {modal.type === 'create' && <CreateModal onClose={closeModal} onSuccess={closeModal} />}
      {modal.type === 'edit'   && <EditModal   grade={modal.grade} onClose={closeModal} onSuccess={closeModal} />}
      {modal.type === 'view'   && (
        <ViewModal
          id={modal.id}
          onClose={closeModal}
          onEdit={() => {
            const g = (data ?? []).find((x) => x.id === modal.id);
            if (g) setModal({ type: 'edit', grade: g });
          }}
        />
      )}
      {modal.type === 'delete' && <DeleteModal grade={modal.grade} onClose={closeModal} onDeleted={closeModal} />}
    </>
  );
}
