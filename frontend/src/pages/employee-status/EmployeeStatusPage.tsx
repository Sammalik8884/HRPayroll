import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus, Search, Edit2, Trash2, X, UserCheck,
  Loader2, AlertTriangle, RefreshCw, Eye,
} from 'lucide-react';
import { employeeStatusApi, type EmployeeStatusDto } from '@/services/employeeStatusApi';

// ─── Schema ───────────────────────────────────────────────────────────────────
const schema = z.object({ name: z.string().min(2, 'Name must be at least 2 characters') });
type FormValues = z.infer<typeof schema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}
function hueFromName(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return `hsl(${((Math.abs(h) % 60) + 200)}, 50%, 87%)`;
}

// ─── Responsive CSS ───────────────────────────────────────────────────────────
const RESPONSIVE_CSS = `
  @keyframes spin    { to { transform: rotate(360deg); } }
  @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse   { 0%,100%{ opacity:.6 } 50%{ opacity:.3 } }

  .es-page-header  { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .es-search-wrap  { padding:12px 14px; display:flex; gap:10px; align-items:center; }
  .es-search-inner { position:relative; flex:1 1 0; min-width:0; }
  .es-skeleton     { height:64px; background:var(--color-paper); border-radius:var(--radius-cards); border:1px solid rgba(18,23,24,0.08); animation:pulse 1.5s ease-in-out infinite; }
  .es-modal-box    { width:100%; max-width:420px; padding:0; overflow:hidden; animation:slideUp 0.18s ease; }

  .es-row          { padding:12px 16px; display:flex; align-items:center; gap:12px; transition:border-color 0.15s; }
  .es-row-avatar   { width:40px; height:40px; border-radius:var(--radius-lg); display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:700; color:var(--color-ink); flex-shrink:0; }
  .es-row-info     { flex:1; min-width:0; }
  .es-row-name     { font-size:14px; font-weight:500; color:var(--color-ink); }
  .es-row-right    { display:flex; align-items:center; gap:8px; flex-shrink:0; }
  .es-row-actions  { display:flex; gap:4px; }
  .es-id-chip      { font-size:11px; font-family:monospace; background:rgba(18,23,24,0.06); border-radius:4px; padding:1px 6px; color:rgba(18,23,24,0.55); white-space:nowrap; }

  @media (max-width:480px) {
    .es-row          { flex-wrap:wrap; padding:11px 13px; gap:8px; }
    .es-row-right    { width:100%; justify-content:space-between; }
    .es-modal-box    { max-width:calc(100vw - 32px) !important; }
    .es-page-title   { font-size:21px !important; }
    .es-add-btn      { font-size:13px !important; padding:9px 13px !important; }
  }
`;

// ─── Small shared pieces ──────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{msg}</p>;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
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

// ─── Modal Shell ──────────────────────────────────────────────────────────────
function ModalShell({ title, onClose, busy, submitLabel, onSubmit, children }: {
  title: string; onClose: () => void; busy: boolean; submitLabel: string;
  onSubmit: (e: React.FormEvent) => void; children: React.ReactNode;
}) {
  return (
    <div className="es-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, overflowY: 'auto' }}>
      <div className="card es-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px 14px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ width: 32, height: 32, background: 'var(--color-apricot)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserCheck size={15} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>{title}</h2>
          </div>
          <button onClick={onClose} style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}>
            <X size={13} />
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '60vh', overflowY: 'auto' }}>
            {children}
          </div>
          <div style={{ padding: '12px 22px 18px', borderTop: '1px solid rgba(18,23,24,0.08)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} disabled={busy} className="btn-ghost" style={{ fontSize: 13, padding: '8px 14px' }}>Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary" style={{ fontSize: 13, padding: '8px 16px' }}>
              {busy ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />Saving…</> : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Create Modal ─────────────────────────────────────────────────────────────
function CreateModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<any>({
    resolver: zodResolver(schema), defaultValues: { name: '' },
  });
  const mut = useMutation({
    mutationFn: employeeStatusApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employee-statuses'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to create'),
  });
  const busy = isSubmitting || mut.isPending;
  return (
    <ModalShell title="Add Employee Status" onClose={onClose} busy={busy} submitLabel="Create" onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
          <UserCheck size={12} style={{ color: 'rgba(18,23,24,0.4)' }} /> Status Name <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <input {...register('name')} placeholder="e.g. Active, On Leave, Resigned" style={errors.name ? inpErr : inp} />
        <FieldError msg={errors.name?.message as string} />
      </div>
    </ModalShell>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────
function EditModal({ status, onClose }: { status: EmployeeStatusDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [apiErr, setApiErr] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<any>({
    resolver: zodResolver(schema), defaultValues: { name: status.name },
  });
  const mut = useMutation({
    mutationFn: (dto: FormValues) => employeeStatusApi.update(status.id, dto),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employee-statuses'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setApiErr(e?.response?.data?.message || 'Failed to update'),
  });
  const busy = isSubmitting || mut.isPending;
  return (
    <ModalShell title="Edit Employee Status" onClose={onClose} busy={busy} submitLabel="Save Changes" onSubmit={handleSubmit((d) => { setApiErr(''); mut.mutate(d); })}>
      {apiErr && <ApiErrBanner msg={apiErr} />}
      <div>
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
          <UserCheck size={12} style={{ color: 'rgba(18,23,24,0.4)' }} /> Status Name <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <input {...register('name')} placeholder="e.g. Active" style={errors.name ? inpErr : inp} />
        <FieldError msg={errors.name?.message as string} />
      </div>
    </ModalShell>
  );
}

// ─── View Modal ───────────────────────────────────────────────────────────────
function ViewModal({ status, onClose, onEdit }: { status: EmployeeStatusDto; onClose: () => void; onEdit: () => void }) {
  const bg = hueFromName(status.name);
  return (
    <div className="es-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="card es-modal-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px 14px', borderBottom: '1px solid rgba(18,23,24,0.08)' }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-ink)' }}>Status Details</h2>
          <button onClick={onClose} style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.5)' }}><X size={13} /></button>
        </div>
        <div style={{ padding: '18px 22px' }}>
          <div style={{ background: bg, borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 46, height: 46, borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: 'var(--color-ink)', flexShrink: 0 }}>
              {initials(status.name)}
            </div>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', wordBreak: 'break-word' }}>{status.name}</h3>
          </div>
          {[
            { label: 'Status ID', value: `#${status.id}` },
            { label: 'Name',      value: status.name },
          ].map(({ label, value }) => (
            <div key={label} style={{ display: 'flex', gap: 12, padding: '9px 0', borderBottom: '1px solid rgba(18,23,24,0.06)' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(18,23,24,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 14, color: 'var(--color-ink)', wordBreak: 'break-word' }}>{value}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '10px 22px 16px', borderTop: '1px solid rgba(18,23,24,0.08)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="btn-ghost" style={{ fontSize: 13, padding: '7px 13px' }}>Close</button>
          <button onClick={() => { onClose(); onEdit(); }} className="btn-primary" style={{ fontSize: 13, padding: '7px 13px' }}>
            <Edit2 size={12} /> Edit
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────
function DeleteModal({ status, onClose }: { status: EmployeeStatusDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const del = useMutation({
    mutationFn: () => employeeStatusApi.remove(status.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employee-statuses'] }); onClose(); },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (e: any) => setErr(e?.response?.data?.message || 'Failed to delete'),
  });
  return (
    <div className="es-modal-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(18,23,24,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="card" style={{ width: '100%', maxWidth: 350, padding: '24px 22px 20px' }}>
        <div style={{ width: 40, height: 40, background: '#fee2e2', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
          <AlertTriangle size={18} style={{ color: '#dc2626' }} />
        </div>
        <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-ink)', marginBottom: 6, wordBreak: 'break-word' }}>Delete "{status.name}"?</h3>
        <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.55)', lineHeight: 1.5 }}>This action is <strong>permanent</strong> and cannot be undone.</p>
        {err && <div style={{ background: '#fee2e2', borderRadius: 'var(--radius-lg)', padding: '9px 12px', fontSize: 13, color: '#991b1b', marginTop: 10 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <button onClick={onClose} disabled={del.isPending} className="btn-ghost" style={{ fontSize: 13, padding: '8px 14px' }}>Cancel</button>
          <button onClick={() => del.mutate()} disabled={del.isPending} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 14px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 'var(--radius-buttons)', cursor: del.isPending ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 500, opacity: del.isPending ? 0.7 : 1 }}>
            {del.isPending ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />Deleting…</> : <><Trash2 size={13} />Delete</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────
function StatusRow({ status, onView, onEdit, onDelete }: { status: EmployeeStatusDto; onView: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card es-row"
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.18)')}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(18,23,24,0.08)')}>
      <div className="es-row-avatar" style={{ background: hueFromName(status.name) }}>{initials(status.name)}</div>
      <div className="es-row-info">
        <div className="es-row-name">{status.name}</div>
      </div>
      <div className="es-row-right">
        <span className="es-id-chip">#{status.id}</span>
        <div className="es-row-actions">
          {([
            { icon: Eye,    cb: onView,   danger: false, title: 'View'   },
            { icon: Edit2,  cb: onEdit,   danger: false, title: 'Edit'   },
            { icon: Trash2, cb: onDelete, danger: true,  title: 'Delete' },
          ] as const).map(({ icon: Icon, cb, danger, title }) => (
            <button key={title} onClick={cb} title={title}
              style={{ width: 29, height: 29, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: `1px solid ${danger ? 'rgba(220,38,38,0.2)' : 'rgba(18,23,24,0.12)'}`, background: 'transparent', cursor: 'pointer', color: danger ? '#dc2626' : 'rgba(18,23,24,0.5)' }}>
              <Icon size={12} />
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
  | { type: 'edit';   status: EmployeeStatusDto }
  | { type: 'view';   status: EmployeeStatusDto }
  | { type: 'delete'; status: EmployeeStatusDto };

export function EmployeeStatusPage() {
  const [search, setSearch] = useState('');
  const [modal, setModal]   = useState<Modal>({ type: 'none' });
  const close               = () => setModal({ type: 'none' });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['employee-statuses'],
    queryFn:  () => employeeStatusApi.getAll().then((r) => r.data ?? []),
  });

  const list = (data ?? []).filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <style>{RESPONSIVE_CSS}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Header */}
        <div className="es-page-header">
          <div>
            <h1 className="es-page-title" style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.2px', color: 'var(--color-ink)', marginBottom: 3 }}>Employee Statuses</h1>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.5)' }}>
              {isLoading ? 'Loading…' : `${data?.length ?? 0} statuses`}
            </p>
          </div>
          <button className="btn-primary es-add-btn" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 14, padding: '10px 18px', whiteSpace: 'nowrap' }}>
            <Plus size={14} /> Add Status
          </button>
        </div>

        {/* Search */}
        <div className="card es-search-wrap">
          <div className="es-search-inner">
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(18,23,24,0.35)' }} />
            <input type="text" placeholder="Search statuses…" value={search} onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'var(--color-linen)', fontSize: 14, color: 'var(--color-ink)', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
          </div>
          <button onClick={() => refetch()} title="Refresh" style={{ width: 33, height: 33, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(18,23,24,0.1)', background: 'transparent', cursor: 'pointer', color: 'rgba(18,23,24,0.45)', flexShrink: 0 }}>
            <RefreshCw size={13} />
          </button>
        </div>

        {/* Skeletons */}
        {isLoading && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{[1,2,3].map((i) => <div key={i} className="es-skeleton" />)}</div>}

        {/* Error */}
        {isError && !isLoading && (
          <div className="card" style={{ padding: '36px 20px', textAlign: 'center' }}>
            <AlertTriangle size={30} style={{ color: '#f87171', margin: '0 auto 10px' }} />
            <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 14 }}>Failed to load employee statuses</p>
            <button onClick={() => refetch()} className="btn-primary" style={{ fontSize: 13, padding: '8px 15px' }}><RefreshCw size={13} /> Retry</button>
          </div>
        )}

        {/* Empty */}
        {!isLoading && !isError && list.length === 0 && (
          <div className="card" style={{ padding: '56px 24px', textAlign: 'center' }}>
            <div style={{ width: 54, height: 54, background: 'var(--color-apricot)', borderRadius: 'var(--radius-xl)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <UserCheck size={22} style={{ color: 'var(--color-ink)' }} />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)', marginBottom: 6 }}>
              {search ? 'No statuses match your search' : 'No employee statuses yet'}
            </h2>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.45)', maxWidth: 280, margin: '0 auto 18px' }}>
              {search ? 'Try a different search term.' : 'Create your first employee status to get started.'}
            </p>
            {!search && <button className="btn-primary" onClick={() => setModal({ type: 'create' })} style={{ fontSize: 13 }}><Plus size={13} /> Add Status</button>}
          </div>
        )}

        {/* List */}
        {!isLoading && !isError && list.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {list.map((s) => (
              <StatusRow key={s.id} status={s}
                onView={() => setModal({ type: 'view', status: s })}
                onEdit={() => setModal({ type: 'edit', status: s })}
                onDelete={() => setModal({ type: 'delete', status: s })} />
            ))}
          </div>
        )}
      </div>

      {modal.type === 'create' && <CreateModal onClose={close} />}
      {modal.type === 'edit'   && <EditModal   status={modal.status} onClose={close} />}
      {modal.type === 'view'   && <ViewModal   status={modal.status} onClose={close} onEdit={() => setModal({ type: 'edit', status: modal.status })} />}
      {modal.type === 'delete' && <DeleteModal status={modal.status} onClose={close} />}
    </>
  );
}
