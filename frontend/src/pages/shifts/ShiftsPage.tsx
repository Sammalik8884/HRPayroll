import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus, Search, Edit2, Trash2, X, Clock, Loader2,
  ToggleLeft, ToggleRight, AlertTriangle, RefreshCw, Eye,
} from 'lucide-react';
import { shiftApi, type ShiftDto } from '@/services/shiftApi';

// ─── Schemas ──────────────────────────────────────────────────────────────────
const createSchema = z.object({
  name:             z.string().min(2, 'Name must be at least 2 characters'),
  startTime:        z.string().min(1, 'Start time is required'),
  endTime:          z.string().min(1, 'End time is required'),
  graceMinutes:     z.coerce.number().min(0).default(0),
  lateAfterMinutes: z.coerce.number().min(0).default(0),
  halfDayMinutes:   z.coerce.number().min(0).default(0),
  standardHours:    z.coerce.number().min(0.5).default(8),
});
const updateSchema = createSchema.extend({ isActive: z.boolean().default(true) });
type CreateForm = z.infer<typeof createSchema>;
type UpdateForm = z.infer<typeof updateSchema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}
function hueFromName(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return `hsl(${((Math.abs(h) % 60) + 180)}, 50%, 88%)`;
}
/** "HH:mm:ss" → "HH:mm" for display */
function fmtTime(t: string | undefined | null): string {
  return t ? t.slice(0, 5) : '—';
}
/** "HH:mm" → "HH:mm:00" for the backend */
function normalizeTime(t: string): string {
  return t.length === 5 ? `${t}:00` : t;
}

// ─── Responsive CSS ───────────────────────────────────────────────────────────
const RESPONSIVE_CSS = `
  @keyframes spin    { to { transform: rotate(360deg); } }
  @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse   { 0%,100%{ opacity:.6 } 50%{ opacity:.3 } }

  .shift-page-header  { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .shift-search-wrap  { padding:12px 14px; display:flex; gap:10px; align-items:center; }
  .shift-search-inner { position:relative; flex:1 1 0; min-width:0; }
  .shift-skeleton     { height:70px; background:var(--color-paper); border-radius:var(--radius-cards); border:1px solid rgba(18,23,24,0.08); animation:pulse 1.5s ease-in-out infinite; }
  .shift-modal-box    { width:100%; max-width:540px; padding:0; overflow:hidden; animation:slideUp 0.18s ease; }
  .shift-modal-overlay { position:fixed; inset:0; background:rgba(18,23,24,0.45); z-index:200; display:flex; align-items:center; justify-content:center; padding:16px; overflow-y:auto; }

  .shift-stat-grid  { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
  .shift-stat-btn   { background:var(--color-paper); border:1px solid rgba(18,23,24,0.08); border-radius:var(--radius-cards); padding:12px 14px; text-align:left; cursor:pointer; transition:all 0.15s; }
  .shift-stat-btn.active { background:var(--color-honey); border-color:transparent; }
  .shift-stat-num   { font-size:20px; font-weight:500; color:var(--color-ink); letter-spacing:-0.1px; }
  .shift-stat-label { font-size:11px; color:rgba(18,23,24,0.5); margin-top:2px; }

  .shift-row         { padding:13px 18px; display:flex; align-items:center; gap:12px; transition:border-color 0.15s; }
  .shift-row-avatar  { width:42px; height:42px; border-radius:var(--radius-lg); display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:700; color:var(--color-ink); flex-shrink:0; }
  .shift-row-info    { flex:1; min-width:0; }
  .shift-row-name    { font-size:14px; font-weight:500; color:var(--color-ink); margin-bottom:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .shift-row-meta    { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .shift-time-chip   { font-size:12px; color:rgba(18,23,24,0.55); font-weight:500; white-space:nowrap; }
  .shift-hours-chip  { font-size:11px; background:var(--color-apricot); border-radius:var(--radius-tags); padding:1px 8px; color:var(--color-ink); white-space:nowrap; font-weight:500; }
  .shift-row-right   { display:flex; align-items:center; gap:8px; flex-shrink:0; }
  .shift-row-actions { display:flex; gap:4px; }

  .shift-form-grid { display:grid; grid-template-columns:1fr 1fr; gap:0 14px; }

  @media (max-width:480px) {
    .shift-row          { flex-wrap:wrap; padding:11px 13px; gap:9px; }
    .shift-row-right    { width:100%; justify-content:space-between; }
    .shift-modal-box    { max-width:calc(100vw - 32px); }
    .shift-page-title   { font-size:21px !important; }
    .shift-add-btn      { font-size:13px !important; padding:9px 13px !important; }
    .shift-stat-grid    { gap:8px; }
    .shift-stat-btn     { padding:10px 10px !important; }
    .shift-stat-num     { font-size:17px !important; }
    .shift-row-name     { white-space:normal; }
    .shift-form-grid    { grid-template-columns:1fr; }
    .shift-modal-overlay { align-items:center; padding:12px; }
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
const inp = (hasErr = false): React.CSSProperties => ({
  width: '100%', padding: '10px 13px', borderRadius: 'var(--radius-lg)',
  border: hasErr ? '1px solid #f87171' : '1px solid rgba(18,23,24,0.14)',
  background: 'var(--color-paper)', fontSize: 14, color: 'var(--color-ink)',
  outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
});
function FormLabel({ text, required }: { text: string; required?: boolean }) {
  return (
    <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'block', marginBottom: 6 }}>
      {text}{required && <span style={{ color: '#dc2626' }}> *</span>}
    </label>
  );
}
function ActiveToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)' }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)' }}>Active Status</div>
        <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.45)', marginTop: 2 }}>Inactive shifts are disabled for assignment</div>
      </div>
      <button type="button" onClick={() => onChange(!value)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: value ? '#059669' : '#6b7280', display: 'flex', padding: 4 }}>
        {value ? <ToggleRight size={30} /> : <ToggleLeft size={30} />}
      </button>
    </div>
  );
}

// ─── Modal Shell ──────────────────────────────────────────────────────────────
function ModalShell({ title, onClose, busy, submitLabel, onSubmit, children }: {
  title: string; onClose: () => void; busy: boolean; submitLabel: string;
  onSubmit: (e: React.FormEvent) => void; children: React.ReactNode;
}) {
  return (
    <div className="shift-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card shift-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ width: 34, height: 34, background: 'var(--color-linen)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(18,23,24,0.08)' }}>
              <Clock size={15} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>{title}</h2>
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}>
            <X size={14} />
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '60vh', overflowY: 'auto' }}>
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

// ─── Shared form fields ───────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ShiftFormFields({ register, errors }: { register: any; errors: any }) {
  return (
    <>
      <div>
        <FormLabel text="Shift Name" required />
        <input {...register('name')} placeholder="e.g. Morning Shift" style={inp(!!errors.name)} />
        <FieldError msg={errors.name?.message} />
      </div>
      <div className="shift-form-grid">
        <div>
          <FormLabel text="Start Time" required />
          <input {...register('startTime')} type="time" style={inp(!!errors.startTime)} />
          <FieldError msg={errors.startTime?.message} />
        </div>
        <div>
          <FormLabel text="End Time" required />
          <input {...register('endTime')} type="time" style={inp(!!errors.endTime)} />
          <FieldError msg={errors.endTime?.message} />
        </div>
        <div>
          <FormLabel text="Grace Period (min)" />
          <input {...register('graceMinutes')} type="number" min={0} placeholder="0" style={inp()} />
          <FieldError msg={errors.graceMinutes?.message} />
        </div>
        <div>
          <FormLabel text="Late After (min)" />
          <input {...register('lateAfterMinutes')} type="number" min={0} placeholder="0" style={inp()} />
          <FieldError msg={errors.lateAfterMinutes?.message} />
        </div>
        <div>
          <FormLabel text="Half Day After (min)" />
          <input {...register('halfDayMinutes')} type="number" min={0} placeholder="0" style={inp()} />
          <FieldError msg={errors.halfDayMinutes?.message} />
        </div>
        <div>
          <FormLabel text="Standard Hours" />
          <input {...register('standardHours')} type="number" min={0.5} step={0.5} placeholder="8" style={inp()} />
          <FieldError msg={errors.standardHours?.message} />
        </div>
      </div>
    </>
  );
}

// ─── Create Modal ─────────────────────────────────────────────────────────────
function CreateModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<any>({
    resolver: zodResolver(createSchema),
    defaultValues: { graceMinutes: 0, lateAfterMinutes: 0, halfDayMinutes: 0, standardHours: 8 },
  });
  const mut = useMutation({
    mutationFn: (d: CreateForm) => shiftApi.create({ ...d, startTime: normalizeTime(d.startTime), endTime: normalizeTime(d.endTime) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to create shift'),
  });
  const busy = isSubmitting || mut.isPending;
  return (
    <ModalShell title="Add Shift" onClose={onClose} busy={busy} submitLabel="Create Shift"
      onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <ShiftFormFields register={register} errors={errors} />
    </ModalShell>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────
function EditModal({ shift, onClose }: { shift: ShiftDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm<any>({
    resolver: zodResolver(updateSchema),
    defaultValues: {
      name: shift.name, startTime: fmtTime(shift.startTime), endTime: fmtTime(shift.endTime),
      graceMinutes: shift.graceMinutes ?? 0, lateAfterMinutes: shift.lateAfterMinutes ?? 0,
      halfDayMinutes: shift.halfDayMinutes ?? 0, standardHours: shift.standardHours ?? 8,
      isActive: shift.isActive,
    },
  });
  const isActive = watch('isActive');
  const mut = useMutation({
    mutationFn: (d: UpdateForm) => shiftApi.update(shift.id, { ...d, startTime: normalizeTime(d.startTime), endTime: normalizeTime(d.endTime) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to update shift'),
  });
  const busy = isSubmitting || mut.isPending;
  return (
    <ModalShell title="Edit Shift" onClose={onClose} busy={busy} submitLabel="Save Changes"
      onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <ShiftFormFields register={register} errors={errors} />
      <ActiveToggle value={isActive} onChange={(v) => setValue('isActive', v)} />
    </ModalShell>
  );
}

// ─── View Modal ───────────────────────────────────────────────────────────────
function ViewModal({ shift, onClose, onEdit }: { shift: ShiftDto; onClose: () => void; onEdit: () => void }) {
  const bg = hueFromName(shift.name);
  return (
    <div className="shift-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card shift-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>Shift Details</h2>
          <button onClick={onClose} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}><X size={14} /></button>
        </div>
        <div style={{ padding: '20px 24px', maxHeight: '65vh', overflowY: 'auto' }}>
          <div style={{ background: bg, borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, color: 'var(--color-ink)', flexShrink: 0 }}>
              {initials(shift.name)}
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)' }}>{shift.name}</h3>
              <span className={shift.isActive ? 'badge-success' : 'badge-neutral'} style={{ marginTop: 4, display: 'inline-block' }}>
                {shift.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
            {[
              { label: 'Start Time',       value: fmtTime(shift.startTime) },
              { label: 'End Time',         value: fmtTime(shift.endTime) },
              { label: 'Grace Period',     value: `${shift.graceMinutes ?? 0} min` },
              { label: 'Late After',       value: `${shift.lateAfterMinutes ?? 0} min` },
              { label: 'Half Day After',   value: `${shift.halfDayMinutes ?? 0} min` },
              { label: 'Standard Hours',   value: `${shift.standardHours ?? 0}h` },
            ].map(({ label, value }) => (
              <div key={label} style={{ padding: '9px 0', borderBottom: '1px solid rgba(18,23,24,0.06)' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(18,23,24,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 14, color: 'var(--color-ink)' }}>{value}</div>
              </div>
            ))}
          </div>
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
function DeleteModal({ shift, onClose }: { shift: ShiftDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const del = useMutation({
    mutationFn: () => shiftApi.remove(shift.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shifts'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setErr(e?.response?.data?.message || 'Failed to delete shift'),
  });
  return (
    <div className="shift-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card" style={{ width: '100%', maxWidth: 360, padding: '26px 24px 22px' }}>
        <div style={{ width: 42, height: 42, background: '#fee2e2', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
          <AlertTriangle size={19} style={{ color: '#dc2626' }} />
        </div>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 6, wordBreak: 'break-word' }}>Delete "{shift.name}"?</h3>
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

// ─── Row ──────────────────────────────────────────────────────────────────────
function ShiftRow({ shift, onView, onEdit, onDelete }: { shift: ShiftDto; onView: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card shift-row"
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.18)')}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.08)')}>
      <div className="shift-row-avatar" style={{ background: hueFromName(shift.name) }}>{initials(shift.name)}</div>
      <div className="shift-row-info">
        <div className="shift-row-name">{shift.name}</div>
        <div className="shift-row-meta">
          <span className="shift-time-chip">{fmtTime(shift.startTime)} – {fmtTime(shift.endTime)}</span>
          {shift.standardHours != null && <span className="shift-hours-chip">{shift.standardHours}h</span>}
        </div>
      </div>
      <div className="shift-row-right">
        <span className={shift.isActive ? 'badge-success' : 'badge-neutral'} style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
          {shift.isActive ? 'Active' : 'Inactive'}
        </span>
        <div className="shift-row-actions">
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
  | { type: 'edit';   shift: ShiftDto }
  | { type: 'view';   shift: ShiftDto }
  | { type: 'delete'; shift: ShiftDto };

export function ShiftsPage() {
  const [search, setSearch]             = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');
  const [modal, setModal]               = useState<Modal>({ type: 'none' });
  const close                           = () => setModal({ type: 'none' });

  // ✅ Extract .data from the ApiResponse wrapper
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['shifts'],
    queryFn:  () => shiftApi.getAll().then((r) => r.data ?? []),
  });

  const shifts = data ?? [];
  const filtered = useMemo(() =>
    shifts
      .filter((s) => filterActive === 'all' ? true : filterActive === 'active' ? s.isActive : !s.isActive)
      .filter((s) => s.name.toLowerCase().includes(search.toLowerCase())),
    [shifts, filterActive, search]
  );

  const total    = shifts.length;
  const active   = shifts.filter((s) => s.isActive).length;
  const inactive = total - active;

  return (
    <>
      <style>{RESPONSIVE_CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Header */}
        <div className="shift-page-header">
          <div>
            <h1 className="shift-page-title" style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.2px', color: 'var(--color-ink)', marginBottom: 3 }}>Shifts</h1>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.5)' }}>
              {isLoading ? 'Loading…' : `${total} shifts · ${active} active`}
            </p>
          </div>
          <button className="btn-primary shift-add-btn" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 14, padding: '10px 18px', whiteSpace: 'nowrap' }}>
            <Plus size={14} /> Add Shift
          </button>
        </div>

        {/* Stat tabs */}
        {!isLoading && !isError && total > 0 && (
          <div className="shift-stat-grid">
            {([
              { key: 'all'      as const, label: 'Total',    value: total    },
              { key: 'active'   as const, label: 'Active',   value: active   },
              { key: 'inactive' as const, label: 'Inactive', value: inactive },
            ]).map((s) => (
              <button key={s.key} className={`shift-stat-btn${filterActive === s.key ? ' active' : ''}`} onClick={() => setFilterActive(s.key)}>
                <div className="shift-stat-num">{s.value}</div>
                <div className="shift-stat-label">{s.label}</div>
              </button>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="card shift-search-wrap">
          <div className="shift-search-inner">
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(18,23,24,0.35)' }} />
            <input type="text" placeholder="Search shifts…" value={search} onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)', fontSize: 14, color: 'var(--color-ink)', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
          </div>
          <button onClick={() => refetch()} title="Refresh" style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.45)', flexShrink: 0 }}>
            <RefreshCw size={13} />
          </button>
        </div>

        {/* Skeletons */}
        {isLoading && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{[1,2,3].map((i) => <div key={i} className="shift-skeleton" />)}</div>}

        {/* Error */}
        {isError && !isLoading && (
          <div className="card" style={{ padding: '36px 20px', textAlign: 'center' }}>
            <AlertTriangle size={30} style={{ color: '#f87171', margin: '0 auto 10px' }} />
            <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 14 }}>Failed to load shifts</p>
            <button onClick={() => refetch()} className="btn-primary" style={{ fontSize: 13, padding: '8px 15px' }}><RefreshCw size={13} /> Retry</button>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="card" style={{ padding: '56px 24px', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, background: 'var(--color-linen)', borderRadius: 'var(--radius-xl)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', border: '1px solid rgba(18,23,24,0.08)' }}>
              <Clock size={24} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
              {search || filterActive !== 'all' ? 'No shifts match your search' : 'No shifts yet'}
            </h2>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.45)', maxWidth: 280, margin: '0 auto 18px' }}>
              {search || filterActive !== 'all' ? 'Try adjusting your filters.' : 'Create your first shift to get started.'}
            </p>
            {!search && filterActive === 'all' && (
              <button className="btn-primary" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 13 }}><Plus size={13} /> Add Shift</button>
            )}
          </div>
        )}

        {/* List */}
        {!isLoading && !isError && filtered.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filtered.map((s) => (
              <ShiftRow key={s.id} shift={s}
                onView={() => setModal({ type: 'view', shift: s })}
                onEdit={() => setModal({ type: 'edit', shift: s })}
                onDelete={() => setModal({ type: 'delete', shift: s })} />
            ))}
          </div>
        )}
      </div>

      {modal.type === 'create' && <CreateModal onClose={close} />}
      {modal.type === 'edit'   && <EditModal   shift={modal.shift} onClose={close} />}
      {modal.type === 'view'   && <ViewModal   shift={modal.shift} onClose={close} onEdit={() => setModal({ type: 'edit', shift: modal.shift })} />}
      {modal.type === 'delete' && <DeleteModal shift={modal.shift} onClose={close} />}
    </>
  );
}
