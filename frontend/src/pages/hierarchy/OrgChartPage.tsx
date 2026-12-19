import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, UserCog, Users } from 'lucide-react';
import {
  PageHeader, SearchInput, FilterBar, Modal, Badge, ErrorState, EmptyState,
  Skeleton, RequirePerm, Field, Spinner,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { usePermission } from '@/hooks/usePermission';
import { hierarchyApi, type OrgTreeNodeDto } from '@/services/hierarchyApi';
import { employeeApi } from '@/services/employeeApi';
import { toast } from '@/store/toastStore';
import { apiError } from '@/utils/format';

export default function OrgChartPage() {
  return (
    <RequirePerm perm="Employees.View">
      <OrgChartContent />
    </RequirePerm>
  );
}

function OrgChartContent() {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const canManage = usePermission('Hierarchy.Manage');
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [assignTarget, setAssignTarget] = useState<OrgTreeNodeDto | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const q = useQuery({
    queryKey: ['org-tree'],
    queryFn: () => hierarchyApi.getOrgTree().then((r) => r.data ?? []),
  });

  const nodes = q.data ?? [];
  const searchLower = search.trim().toLowerCase();

  const { childrenMap, roots } = useMemo(() => {
    const map = new Map<number, OrgTreeNodeDto[]>();
    const rootList: OrgTreeNodeDto[] = [];
    for (const n of nodes) {
      if (n.managerId == null) {
        rootList.push(n);
      } else {
        const arr = map.get(n.managerId) ?? [];
        arr.push(n);
        map.set(n.managerId, arr);
      }
    }
    return { childrenMap: map, roots: rootList };
  }, [nodes]);

  const toggle = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const renderNode = (node: OrgTreeNodeDto): ReactNode => {
    const kids = childrenMap.get(node.id) ?? [];
    const isCollapsed = collapsed.has(node.id);
    const matches =
      !!searchLower &&
      (node.name.toLowerCase().includes(searchLower) ||
        node.employeeCode.toLowerCase().includes(searchLower) ||
        node.department.toLowerCase().includes(searchLower) ||
        node.designation.toLowerCase().includes(searchLower));

    const indent = Math.min(node.level, 6) * (isMobile ? 12 : 20);

    return (
      <div key={node.id}>
        <div
          className="card"
          style={{
            marginLeft: indent,
            marginBottom: 8,
            padding: '10px 14px',
            border: matches ? '2px solid var(--color-honey)' : '1px solid rgba(18,23,24,0.08)',
            background: matches ? 'var(--color-apricot)' : 'var(--color-paper)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            {kids.length > 0 ? (
              <button type="button" className="ui-icon-btn" onClick={() => toggle(node.id)}>
                {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
              </button>
            ) : (
              <span style={{ width: 24 }} />
            )}
            <div style={{ minWidth: 0 }}>
              <Link to={`/employees/${node.id}`} style={{ fontWeight: 600, fontSize: 14, color: 'var(--color-ink)', textDecoration: 'none' }}>
                {node.name}
              </Link>
              <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)', wordBreak: 'break-word' }}>
                {node.employeeCode} · {node.designation} · {node.department}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {node.directReportCount > 0 && <Badge variant="info">{node.directReportCount} reports</Badge>}
            {canManage && (
              <button type="button" className="ui-icon-btn" title="Change Manager" onClick={() => setAssignTarget(node)}>
                <UserCog size={14} />
              </button>
            )}
          </div>
        </div>
        {!isCollapsed && kids.map(renderNode)}
      </div>
    );
  };

  return (
    <div className="ui-page">
      <PageHeader
        title="Organization Chart"
        subtitle="Reporting hierarchy across departments and levels"
        actions={
          canManage && (
            <button type="button" className="btn-primary" onClick={() => setBulkOpen(true)} style={{ padding: '10px 16px', fontSize: 14 }}>
              <Users size={15} /> Bulk Assign Manager
            </button>
          )
        }
      />

      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Highlight employee, department or title…" />
      </FilterBar>

      {q.isLoading && <Skeleton height={220} />}
      {q.isError && <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />}
      {!q.isLoading && !q.isError && nodes.length === 0 && (
        <EmptyState title="No employees in hierarchy" description="Create active employees to view the reporting chart." />
      )}
      {!q.isLoading && !q.isError && nodes.length > 0 && <div>{roots.map(renderNode)}</div>}

      {assignTarget && <AssignManagerModal node={assignTarget} onClose={() => setAssignTarget(null)} />}
      {bulkOpen && <BulkAssignModal onClose={() => setBulkOpen(false)} />}
    </div>
  );
}

function AssignManagerModal({ node, onClose }: { node: OrgTreeNodeDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [managerId, setManagerId] = useState<number | null>(node.managerId ?? null);

  const mut = useMutation({
    mutationFn: () => hierarchyApi.assignManager(node.id, managerId),
    onSuccess: () => {
      toast.success('Reporting manager updated');
      qc.invalidateQueries({ queryKey: ['org-tree'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Assign Manager · ${node.name}`}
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
      <Field label="Reporting Manager">
        <EmployeePicker value={managerId} onChange={setManagerId} excludeId={node.id} placeholder="None (Top Level)" />
      </Field>
    </Modal>
  );
}

function BulkAssignModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [managerId, setManagerId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const empQ = useQuery({
    queryKey: ['employees-lookup', ''],
    queryFn: () => employeeApi.lookup().then((r) => r.data ?? []),
  });

  const mut = useMutation({
    mutationFn: () => hierarchyApi.bulkAssign(managerId, selectedIds),
    onSuccess: () => {
      toast.success('Managers assigned');
      qc.invalidateQueries({ queryKey: ['org-tree'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const toggle = (id: number) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <Modal
      open
      onClose={onClose}
      title="Bulk Assign Manager"
      size="md"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || selectedIds.length === 0} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Assign ({selectedIds.length})
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Target Manager">
          <EmployeePicker value={managerId} onChange={setManagerId} placeholder="None (Top Level)" />
        </Field>
        <Field label="Employees to Update">
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, border: '1px solid rgba(18,23,24,0.1)', borderRadius: 'var(--radius-lg)', padding: 10 }}>
            {(empQ.data ?? [])
              .filter((e) => e.id !== managerId)
              .map((e) => (
                <label key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectedIds.includes(e.id)} onChange={() => toggle(e.id)} />
                  <span>{e.employeeCode} · {e.fullName} ({e.departmentName})</span>
                </label>
              ))}
          </div>
        </Field>
      </div>
    </Modal>
  );
}
