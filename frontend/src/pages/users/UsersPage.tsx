import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Shield, KeyRound, UserCheck, Ban, Link2 } from 'lucide-react';
import {
  PageHeader, FilterBar, SearchInput, DataTable, Pagination, Modal, ConfirmDialog,
  Field, Input, Select, FormGrid, Badge, ErrorState, RequirePerm, Spinner, type Column,
} from '@/components/ui';
import { usePagedList } from '@/hooks/usePagedList';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { userAdminApi, type UserDto } from '@/services/userAdminApi';
import { roleAdminApi } from '@/services/roleAdminApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate } from '@/utils/format';

export default function UsersPage() {
  return (
    <RequirePerm perm="Users.Manage">
      <UsersContent />
    </RequirePerm>
  );
}

function UsersContent() {
  const qc = useQueryClient();
  const { page, setPage, pageSize, setPageSize, search, debouncedSearch, setSearch, filters, setFilter } =
    usePagedList<{ isActive: string }>({ isActive: 'all' });

  const [createOpen, setCreateOpen] = useState(false);
  const [rolesModal, setRolesModal] = useState<UserDto | null>(null);
  const [resetModal, setResetModal] = useState<UserDto | null>(null);
  const [linkModal, setLinkModal] = useState<UserDto | null>(null);
  const [toggleTarget, setToggleTarget] = useState<UserDto | null>(null);

  const usersQ = useQuery({
    queryKey: ['users', page, pageSize, debouncedSearch, filters.isActive],
    queryFn: () =>
      userAdminApi
        .getPaged({
          page,
          pageSize,
          search: debouncedSearch || undefined,
          isActive: filters.isActive === 'all' ? undefined : filters.isActive === 'active',
        })
        .then((r) => r.data!),
  });

  const rolesQ = useQuery({
    queryKey: ['roles'],
    queryFn: () => roleAdminApi.getAll().then((r) => r.data ?? []),
  });

  const toggleMut = useMutation({
    mutationFn: (u: UserDto) => (u.isActive ? userAdminApi.suspend(u.id) : userAdminApi.activate(u.id)),
    onSuccess: (_res, u) => {
      toast.success(u.isActive ? 'User suspended' : 'User activated');
      qc.invalidateQueries({ queryKey: ['users'] });
      setToggleTarget(null);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const paged = usersQ.data;
  const rows = paged?.items ?? [];

  const columns: Column<UserDto>[] = [
    {
      key: 'fullName',
      header: 'User',
      render: (u) => (
        <div>
          <div style={{ fontWeight: 500 }}>{u.fullName}</div>
          <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>{u.email}</div>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Roles',
      render: (u) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {u.roles.length === 0 ? (
            <Badge variant="neutral">No Role</Badge>
          ) : (
            u.roles.map((r) => (
              <Badge key={r.id} variant={r.name === 'Admin' ? 'warning' : 'info'}>
                {r.name}
              </Badge>
            ))
          )}
        </div>
      ),
    },
    {
      key: 'employee',
      header: 'Linked Employee',
      hideBelow: 'lg',
      render: (u) =>
        u.employeeName ? (
          <span>
            {u.employeeCode ? `${u.employeeCode} · ` : ''}
            {u.employeeName}
          </span>
        ) : (
          <span style={{ color: 'rgba(18,23,24,0.4)' }}>Unlinked</span>
        ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (u) => <Badge variant={u.isActive ? 'success' : 'error'}>{u.isActive ? 'Active' : 'Suspended'}</Badge>,
    },
    {
      key: 'createdAt',
      header: 'Created',
      hideBelow: 'lg',
      render: (u) => <span style={{ fontSize: 13 }}>{fmtDate(u.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button type="button" className="ui-icon-btn" title="Assign Roles" onClick={() => setRolesModal(u)}>
            <Shield size={15} />
          </button>
          <button type="button" className="ui-icon-btn" title="Link Employee" onClick={() => setLinkModal(u)}>
            <Link2 size={15} />
          </button>
          <button type="button" className="ui-icon-btn" title="Reset Password" onClick={() => setResetModal(u)}>
            <KeyRound size={15} />
          </button>
          <button
            type="button"
            className={`ui-icon-btn ${u.isActive ? 'ui-icon-btn-danger' : ''}`}
            title={u.isActive ? 'Suspend' : 'Activate'}
            onClick={() => setToggleTarget(u)}
          >
            {u.isActive ? <Ban size={15} /> : <UserCheck size={15} />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="ui-page">
      <PageHeader
        title="Users"
        subtitle="Manage login accounts, role assignments and employee links"
        actions={
          <button type="button" className="btn-primary" style={{ padding: '10px 18px', fontSize: 14 }} onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Add User
          </button>
        }
      />

      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or email…" />
        <div className="ui-filter-item">
          <Select value={filters.isActive} onChange={(e) => setFilter('isActive', e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active only</option>
            <option value="suspended">Suspended only</option>
          </Select>
        </div>
      </FilterBar>

      {usersQ.isError ? (
        <ErrorState message={apiError(usersQ.error)} onRetry={() => usersQ.refetch()} />
      ) : (
        <>
          <DataTable columns={columns} data={rows} rowKey={(u) => u.id} loading={usersQ.isLoading} />
          {paged && (
            <Pagination
              page={paged.page}
              pageSize={paged.pageSize}
              totalCount={paged.totalCount}
              totalPages={paged.totalPages}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </>
      )}

      {createOpen && (
        <CreateUserModal roles={rolesQ.data ?? []} onClose={() => setCreateOpen(false)} />
      )}
      {rolesModal && (
        <AssignRolesModal user={rolesModal} roles={rolesQ.data ?? []} onClose={() => setRolesModal(null)} />
      )}
      {resetModal && (
        <ResetPasswordModal user={resetModal} onClose={() => setResetModal(null)} />
      )}
      {linkModal && (
        <LinkEmployeeModal user={linkModal} onClose={() => setLinkModal(null)} />
      )}
      <ConfirmDialog
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => toggleTarget && toggleMut.mutate(toggleTarget)}
        title={toggleTarget?.isActive ? `Suspend ${toggleTarget.fullName}?` : `Activate ${toggleTarget?.fullName}?`}
        message={
          toggleTarget?.isActive
            ? 'Suspended users are immediately blocked from signing in or refreshing tokens.'
            : 'This will restore sign-in access for this account.'
        }
        confirmLabel={toggleTarget?.isActive ? 'Suspend' : 'Activate'}
        danger={!!toggleTarget?.isActive}
        busy={toggleMut.isPending}
      />
    </div>
  );
}

function CreateUserModal({ roles, onClose }: { roles: { id: number; name: string }[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<number[]>([]);

  const mut = useMutation({
    mutationFn: () =>
      userAdminApi.create({
        fullName,
        email,
        password,
        roleIds: selectedRoles,
      }),
    onSuccess: () => {
      toast.success('User created');
      qc.invalidateQueries({ queryKey: ['users'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const toggleRole = (id: number) =>
    setSelectedRoles((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <Modal
      open
      onClose={onClose}
      title="Create User"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} disabled={mut.isPending} style={{ padding: '8px 16px', fontSize: 14 }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={mut.isPending || !fullName.trim() || !email.trim() || password.length < 8}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px', fontSize: 14 }}
          >
            {mut.isPending && <Spinner size={14} />} Create User
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <FormGrid cols={2}>
          <Field label="Full Name" required>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Ayesha Khan" />
          </Field>
          <Field label="Email" required>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@company.com" />
          </Field>
        </FormGrid>
        <Field label="Temporary Password" required hint="Minimum 8 characters">
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </Field>
        <Field label="Roles">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
            {roles.map((r) => {
              const checked = selectedRoles.includes(r.id);
              return (
                <label
                  key={r.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-lg)',
                    border: `1px solid ${checked ? 'var(--color-ink)' : 'rgba(18,23,24,0.14)'}`,
                    background: checked ? 'var(--color-apricot)' : 'var(--color-linen)',
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggleRole(r.id)} />
                  {r.name}
                </label>
              );
            })}
          </div>
        </Field>
      </div>
    </Modal>
  );
}

function AssignRolesModal({
  user,
  roles,
  onClose,
}: {
  user: UserDto;
  roles: { id: number; name: string }[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<number[]>(user.roles.map((r) => r.id));

  const mut = useMutation({
    mutationFn: () => userAdminApi.updateRoles(user.id, selected),
    onSuccess: () => {
      toast.success('Roles updated');
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Roles · ${user.fullName}`}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>
            Cancel
          </button>
          <button type="button" className="btn-primary" disabled={mut.isPending} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save Roles
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {roles.map((r) => {
          const checked = selected.includes(r.id);
          return (
            <label
              key={r.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid rgba(18,23,24,0.1)',
                background: checked ? 'var(--color-linen)' : 'var(--color-paper)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  setSelected((prev) => (prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id]))
                }
              />
              <span style={{ fontWeight: 500, fontSize: 14 }}>{r.name}</span>
            </label>
          );
        })}
      </div>
    </Modal>
  );
}

function ResetPasswordModal({ user, onClose }: { user: UserDto; onClose: () => void }) {
  const [newPassword, setNewPassword] = useState('');
  const mut = useMutation({
    mutationFn: () => userAdminApi.resetPassword(user.id, newPassword),
    onSuccess: () => {
      toast.success('Password reset successfully');
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Reset Password · ${user.fullName}`}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={mut.isPending || newPassword.length < 8}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px', fontSize: 14 }}
          >
            {mut.isPending && <Spinner size={14} />} Reset Password
          </button>
        </>
      }
    >
      <Field label="New Password" required hint="Minimum 8 characters">
        <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" />
      </Field>
    </Modal>
  );
}

function LinkEmployeeModal({ user, onClose }: { user: UserDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [empId, setEmpId] = useState<number | null>(user.employeeId ?? null);

  const mut = useMutation({
    mutationFn: () => userAdminApi.linkEmployee(user.id, empId),
    onSuccess: () => {
      toast.success('Employee link updated');
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Link Employee · ${user.fullName}`}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>
            Cancel
          </button>
          <button type="button" className="btn-primary" disabled={mut.isPending} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save Link
          </button>
        </>
      }
    >
      <Field label="Employee" hint="Select an active employee or leave unlinked">
        <EmployeePicker value={empId} onChange={setEmpId} placeholder="Unlinked" />
      </Field>
    </Modal>
  );
}
