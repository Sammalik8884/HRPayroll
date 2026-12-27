import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Save, Shield } from 'lucide-react';
import {
  PageHeader, Modal, ConfirmDialog, Field, Input, Textarea, Badge,
  ErrorState, RequirePerm, Spinner, Skeleton,
} from '@/components/ui';
import { roleAdminApi, type RoleDto } from '@/services/roleAdminApi';
import { toast } from '@/store/toastStore';
import { apiError } from '@/utils/format';

export default function RolesPage() {
  return (
    <RequirePerm perm="Roles.Manage">
      <RolesContent />
    </RequirePerm>
  );
}

function RolesContent() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [checkedPerms, setCheckedPerms] = useState<Set<string>>(new Set());
  const [roleModal, setRoleModal] = useState<{ mode: 'create' } | { mode: 'edit'; role: RoleDto } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoleDto | null>(null);

  const rolesQ = useQuery({
    queryKey: ['roles'],
    queryFn: () => roleAdminApi.getAll().then((r) => r.data ?? []),
  });

  const catalogQ = useQuery({
    queryKey: ['permissions-catalog'],
    queryFn: () => roleAdminApi.getCatalog().then((r) => r.data ?? []),
  });

  const roles = rolesQ.data ?? [];
  const catalog = catalogQ.data ?? [];
  const selectedRole = roles.find((r) => r.id === selectedId) ?? roles[0] ?? null;

  useEffect(() => {
    if (selectedRole) {
      setSelectedId(selectedRole.id);
      setCheckedPerms(new Set(selectedRole.permissions));
    }
  }, [selectedRole?.id, selectedRole?.permissions.join(',')]);

  const savePermsMut = useMutation({
    mutationFn: () => roleAdminApi.setPermissions(selectedRole!.id, Array.from(checkedPerms)),
    onSuccess: () => {
      toast.success('Permissions saved');
      qc.invalidateQueries({ queryKey: ['roles'] });
      qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => roleAdminApi.remove(id),
    onSuccess: () => {
      toast.success('Role deleted');
      setSelectedId(null);
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ['roles'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const toggleCode = (code: string) => {
    setCheckedPerms((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const toggleGroup = (codes: string[]) => {
    const allChecked = codes.every((c) => checkedPerms.has(c));
    setCheckedPerms((prev) => {
      const next = new Set(prev);
      for (const c of codes) {
        if (allChecked) next.delete(c);
        else next.add(c);
      }
      return next;
    });
  };

  return (
    <div className="ui-page">
      <PageHeader
        title="Roles & Permissions"
        subtitle="Configure role access control across every HR & payroll module"
        actions={
          <button type="button" className="btn-primary" style={{ padding: '10px 18px', fontSize: 14 }} onClick={() => setRoleModal({ mode: 'create' })}>
            <Plus size={16} /> Add Role
          </button>
        }
      />

      {(rolesQ.isError || catalogQ.isError) && (
        <ErrorState message={apiError(rolesQ.error || catalogQ.error)} onRetry={() => { rolesQ.refetch(); catalogQ.refetch(); }} />
      )}

      {(rolesQ.isLoading || catalogQ.isLoading) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Skeleton height={80} />
          <Skeleton height={220} />
        </div>
      )}

      {!rolesQ.isLoading && !catalogQ.isLoading && selectedRole && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 16, alignItems: 'start' }}>
          {/* Role selector card */}
          <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(18,23,24,0.55)', padding: '4px 6px' }}>
              SYSTEM ROLES ({roles.length})
            </div>
            {roles.map((r) => {
              const active = r.id === selectedRole.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-lg)',
                    border: `1px solid ${active ? 'var(--color-ink)' : 'rgba(18,23,24,0.08)'}`,
                    background: active ? 'var(--color-linen)' : 'var(--color-paper)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{r.name}</span>
                      <Badge variant={r.isActive ? 'success' : 'neutral'}>{r.userCount} users</Badge>
                    </div>
                    {r.description && (
                      <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)', marginTop: 3 }}>
                        {r.description}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="ui-icon-btn" title="Edit Role" onClick={() => setRoleModal({ mode: 'edit', role: r })}>
                      <Edit2 size={14} />
                    </button>
                    {r.name !== 'Admin' && (
                      <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete Role" onClick={() => setDeleteTarget(r)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Permission matrix */}
          <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={18} />
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{selectedRole.name} Permissions</h2>
                  <p style={{ fontSize: 12, color: 'rgba(18,23,24,0.5)', margin: 0 }}>
                    {checkedPerms.has('*') ? 'Full wildcard access (*)' : `${checkedPerms.size} permission(s) selected`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                disabled={savePermsMut.isPending}
                onClick={() => savePermsMut.mutate()}
                style={{ padding: '9px 16px', fontSize: 14 }}
              >
                {savePermsMut.isPending ? <Spinner size={14} /> : <Save size={14} />} Save Permissions
              </button>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 14px',
                borderRadius: 'var(--radius-lg)',
                background: checkedPerms.has('*') ? 'var(--color-apricot)' : 'var(--color-linen)',
                border: '1px solid rgba(18,23,24,0.1)',
                cursor: 'pointer',
              }}
            >
              <input type="checkbox" checked={checkedPerms.has('*')} onChange={() => toggleCode('*')} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>Wildcard Super-Admin Access (*)</div>
                <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)' }}>Grants all current and future system permissions</div>
              </div>
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 12 }}>
              {catalog.map((group) => {
                const allChecked = group.permissions.every((p) => checkedPerms.has(p));
                return (
                  <div
                    key={group.module}
                    style={{
                      border: '1px solid rgba(18,23,24,0.08)',
                      borderRadius: 'var(--radius-lg)',
                      padding: 12,
                      background: 'var(--color-linen)',
                    }}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 600, fontSize: 13, marginBottom: 8, cursor: 'pointer' }}>
                      <span>{group.module}</span>
                      <input type="checkbox" checked={allChecked} onChange={() => toggleGroup(group.permissions)} />
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {group.permissions.map((code) => (
                        <label key={code} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={checkedPerms.has('*') || checkedPerms.has(code)}
                            disabled={checkedPerms.has('*')}
                            onChange={() => toggleCode(code)}
                          />
                          <span>{code.split('.')[1] ?? code}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {roleModal && (
        <RoleFormModal
          initial={roleModal.mode === 'edit' ? roleModal.role : undefined}
          onClose={() => setRoleModal(null)}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        title={`Delete role "${deleteTarget?.name}"?`}
        message="Roles assigned to users cannot be deleted."
        confirmLabel="Delete Role"
        busy={deleteMut.isPending}
      />
    </div>
  );
}

function RoleFormModal({ initial, onClose }: { initial?: RoleDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  const mut = useMutation({
    mutationFn: () =>
      initial
        ? roleAdminApi.update(initial.id, { name, description, isActive })
        : roleAdminApi.create({ name, description }),
    onSuccess: () => {
      toast.success(initial ? 'Role updated' : 'Role created');
      qc.invalidateQueries({ queryKey: ['roles'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit Role' : 'New Role'}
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
        <Field label="Role Name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} disabled={initial?.name === 'Admin'} />
        </Field>
        <Field label="Description">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        {initial && initial.name !== 'Admin' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active
          </label>
        )}
      </div>
    </Modal>
  );
}
