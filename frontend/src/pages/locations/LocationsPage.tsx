import { useState, type ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, MapPin, Globe, Edit2, Trash2, ChevronRight, ChevronDown } from 'lucide-react';
import {
  PageHeader, Tabs, FilterBar, SearchInput, DataTable, Pagination, Modal, ConfirmDialog,
  Field, Input, Select, Badge, ErrorState, EmptyState, Spinner, Skeleton, type Column,
} from '@/components/ui';
import { usePagedList } from '@/hooks/usePagedList';
import { usePermission } from '@/hooks/usePermission';
import {
  locationsApi, geoLocationsApi, type LocationDto, type GeoNodeDto,
} from '@/services/masterDataApi';
import { toast } from '@/store/toastStore';
import { apiError } from '@/utils/format';

export default function LocationsPage() {
  const [tab, setTab] = useState('locations');

  return (
    <div className="ui-page">
      <PageHeader
        title="Locations & Geo Hierarchy"
        subtitle="Manage offices, branches and country/province/city hierarchy"
      />
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'locations', label: 'Offices & Locations', icon: <MapPin size={15} /> },
          { key: 'geo', label: 'Geo Tree', icon: <Globe size={15} /> },
        ]}
      />
      {tab === 'locations' ? <LocationsTab /> : <GeoTreeTab />}
    </div>
  );
}

// ─── Locations Tab ────────────────────────────────────────────────────────────
function LocationsTab() {
  const qc = useQueryClient();
  const canEdit = usePermission('MasterData.Manage');
  const { page, setPage, pageSize, setPageSize, search, debouncedSearch, setSearch, filters, setFilter } =
    usePagedList<{ geoLocationId: string; isActive: string }>({ geoLocationId: '', isActive: 'all' });

  const [modal, setModal] = useState<'create' | LocationDto | null>(null);
  const [delTarget, setDelTarget] = useState<LocationDto | null>(null);

  const geoQ = useQuery({
    queryKey: ['geo-tree'],
    queryFn: () => geoLocationsApi.getTree().then((r) => r.data ?? []),
  });

  const q = useQuery({
    queryKey: ['locations', page, pageSize, debouncedSearch, filters.geoLocationId, filters.isActive],
    queryFn: () =>
      locationsApi
        .getPaged({
          page,
          pageSize,
          search: debouncedSearch || undefined,
          geoLocationId: filters.geoLocationId ? Number(filters.geoLocationId) : undefined,
          isActive: filters.isActive === 'all' ? undefined : filters.isActive === 'active',
        })
        .then((r) => r.data!),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => locationsApi.remove(id),
    onSuccess: () => {
      toast.success('Location deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['locations'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const geos = geoQ.data ?? [];

  const columns: Column<LocationDto>[] = [
    { key: 'name', header: 'Name', render: (l) => <span style={{ fontWeight: 500 }}>{l.name}</span> },
    { key: 'geo', header: 'Geo Region', render: (l) => l.geoLocationName },
    { key: 'address', header: 'Address', hideBelow: 'lg', render: (l) => l.address },
    {
      key: 'isActive',
      header: 'Status',
      render: (l) => <Badge variant={l.isActive ? 'success' : 'neutral'}>{l.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            header: 'Actions',
            align: 'right' as const,
            render: (l: LocationDto) => (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <button type="button" className="ui-icon-btn" title="Edit" onClick={() => setModal(l)}><Edit2 size={14} /></button>
                <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete" onClick={() => setDelTarget(l)}><Trash2 size={14} /></button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const paged = q.data;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search location or address…" />
        <div className="ui-filter-item">
          <Select value={filters.geoLocationId} onChange={(e) => setFilter('geoLocationId', e.target.value)}>
            <option value="">All regions</option>
            {geos.map((g) => (
              <option key={g.id} value={g.id}>{g.path}</option>
            ))}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Select value={filters.isActive} onChange={(e) => setFilter('isActive', e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>
        {canEdit && (
          <button type="button" className="btn-primary" onClick={() => setModal('create')} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Add Location
          </button>
        )}
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable columns={columns} data={paged?.items ?? []} rowKey={(l) => l.id} loading={q.isLoading} />
          {paged && (
            <Pagination page={paged.page} pageSize={paged.pageSize} totalCount={paged.totalCount} totalPages={paged.totalPages} onPageChange={setPage} onPageSizeChange={setPageSize} />
          )}
        </>
      )}

      {modal && <LocationFormModal initial={modal === 'create' ? undefined : modal} geos={geos} onClose={() => setModal(null)} />}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete "${delTarget?.name}"?`}
        message="Locations assigned to departments cannot be deleted."
        busy={delMut.isPending}
      />
    </div>
  );
}

function LocationFormModal({
  initial,
  geos,
  onClose,
}: {
  initial?: LocationDto;
  geos: GeoNodeDto[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [geoLocationId, setGeoLocationId] = useState(initial ? String(initial.geoLocationId) : (geos[0] ? String(geos[0].id) : ''));
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  const mut = useMutation({
    mutationFn: () => {
      const gid = Number(geoLocationId);
      return initial
        ? locationsApi.update(initial.id, { name, address, geoLocationId: gid, isActive })
        : locationsApi.create({ name, address, geoLocationId: gid });
    },
    onSuccess: () => {
      toast.success(initial ? 'Location updated' : 'Location created');
      qc.invalidateQueries({ queryKey: ['locations'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit Location' : 'Add Location'}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button
            type="button"
            className="btn-primary"
            disabled={mut.isPending || !name.trim() || !address.trim() || !geoLocationId}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px', fontSize: 14 }}
          >
            {mut.isPending && <Spinner size={14} />} Save
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Location Name" required><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Geo Region" required hint={geos.length === 0 ? 'Add a region under the Geo Tree tab first' : undefined}>
          <Select value={geoLocationId} onChange={(e) => setGeoLocationId(e.target.value)}>
            <option value="">Select region…</option>
            {geos.map((g) => <option key={g.id} value={g.id}>{g.path}</option>)}
          </Select>
        </Field>
        <Field label="Address" required><Input value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
        {initial && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active
          </label>
        )}
      </div>
    </Modal>
  );
}

// ─── Geo Tree Tab ─────────────────────────────────────────────────────────────
function GeoTreeTab() {
  const qc = useQueryClient();
  const canEdit = usePermission('MasterData.Manage');
  const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());
  const [modal, setModal] = useState<{ mode: 'create'; parentId?: number | null } | { mode: 'edit'; node: GeoNodeDto } | null>(null);
  const [delTarget, setDelTarget] = useState<GeoNodeDto | null>(null);

  const q = useQuery({
    queryKey: ['geo-tree'],
    queryFn: () => geoLocationsApi.getTree().then((r) => r.data ?? []),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => geoLocationsApi.remove(id),
    onSuccess: () => {
      toast.success('Geo-location deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['geo-tree'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const nodes = q.data ?? [];
  const childrenMap = new Map<number | null, GeoNodeDto[]>();
  for (const n of nodes) {
    const key = n.parentId ?? null;
    const arr = childrenMap.get(key) ?? [];
    arr.push(n);
    childrenMap.set(key, arr);
  }

  const toggle = (id: number) =>
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const renderBranch = (parentId: number | null): ReactNode => {
    const list = childrenMap.get(parentId) ?? [];
    return list.map((node) => {
      const kids = childrenMap.get(node.id) ?? [];
      const isCollapsed = collapsedIds.has(node.id);
      const indent = Math.min(node.level, 6) * 16;

      return (
        <div key={node.id}>
          <div
            className="card"
            style={{
              padding: '10px 14px',
              marginLeft: indent,
              marginBottom: 8,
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
                <span style={{ width: 36 }} />
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: 14, wordBreak: 'break-word' }}>{node.name}</div>
                <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.5)' }}>{node.type}</div>
              </div>
            </div>

            {canEdit && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="ui-icon-btn" title="Add Child" onClick={() => setModal({ mode: 'create', parentId: node.id })}>
                  <Plus size={14} />
                </button>
                <button type="button" className="ui-icon-btn" title="Edit" onClick={() => setModal({ mode: 'edit', node })}>
                  <Edit2 size={14} />
                </button>
                <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete" onClick={() => setDelTarget(node)}>
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>
          {!isCollapsed && kids.length > 0 && renderBranch(node.id)}
        </div>
      );
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {canEdit && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn-primary" onClick={() => setModal({ mode: 'create', parentId: null })} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Add Root Region
          </button>
        </div>
      )}

      {q.isLoading && <Skeleton height={160} />}
      {q.isError && <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />}
      {!q.isLoading && !q.isError && nodes.length === 0 && (
        <EmptyState title="No geo-locations yet" description="Add a root country/region to organize locations." />
      )}
      {!q.isLoading && !q.isError && nodes.length > 0 && <div>{renderBranch(null)}</div>}

      {modal && (
        <GeoFormModal
          nodes={nodes}
          initial={modal.mode === 'edit' ? modal.node : undefined}
          defaultParentId={modal.mode === 'create' ? modal.parentId ?? null : undefined}
          onClose={() => setModal(null)}
        />
      )}

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete "${delTarget?.name}"?`}
        message="Regions with children or linked locations cannot be deleted."
        busy={delMut.isPending}
      />
    </div>
  );
}

function GeoFormModal({
  nodes,
  initial,
  defaultParentId,
  onClose,
}: {
  nodes: GeoNodeDto[];
  initial?: GeoNodeDto;
  defaultParentId?: number | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState(initial?.type ?? 'Country');
  const [parentId, setParentId] = useState<string>(
    initial ? (initial.parentId ? String(initial.parentId) : '') : (defaultParentId ? String(defaultParentId) : '')
  );

  const mut = useMutation({
    mutationFn: () => {
      const payload = { name, type, parentId: parentId ? Number(parentId) : null };
      return initial ? geoLocationsApi.update(initial.id, payload) : geoLocationsApi.create(payload);
    },
    onSuccess: () => {
      toast.success(initial ? 'Region updated' : 'Region created');
      qc.invalidateQueries({ queryKey: ['geo-tree'] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit Region' : 'Add Region'}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || !name.trim() || !type.trim()} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Name" required><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pakistan, Punjab, Lahore" /></Field>
        <Field label="Type" required>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="Country">Country</option>
            <option value="Province">Province</option>
            <option value="City">City</option>
            <option value="Area">Area</option>
          </Select>
        </Field>
        <Field label="Parent Region">
          <Select value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">None (Root)</option>
            {nodes.filter((n) => n.id !== initial?.id).map((n) => (
              <option key={n.id} value={n.id}>{n.path}</option>
            ))}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}
