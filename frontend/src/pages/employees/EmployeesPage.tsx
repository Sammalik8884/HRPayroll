import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Eye, Edit2, Trash2, Download, Upload, FileSpreadsheet } from 'lucide-react';
import {
  PageHeader, FilterBar, SearchInput, DataTable, Pagination, Select, Badge, Modal,
  ConfirmDialog, ErrorState, RequirePerm, Spinner, type Column,
} from '@/components/ui';
import { usePagedList } from '@/hooks/usePagedList';
import { useLookups } from '@/hooks/useLookups';
import { usePermission } from '@/hooks/usePermission';
import { useAuthImage } from '@/hooks/useAuthImage';
import { employeeApi, type EmployeeListDto } from '@/services/employeeApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate } from '@/utils/format';

function EmployeeAvatar({ id, name, hasPhoto }: { id: number; name: string; hasPhoto: boolean }) {
  const src = useAuthImage(hasPhoto ? `/employees/${id}/photo` : null);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        style={{ width: 38, height: 38, borderRadius: 'var(--radius-lg)', objectFit: 'cover', flexShrink: 0 }}
      />
    );
  }
  return (
    <div
      style={{
        width: 38,
        height: 38,
        borderRadius: 'var(--radius-lg)',
        background: 'var(--color-apricot)',
        color: 'var(--color-ink)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {initials || 'E'}
    </div>
  );
}

export function EmployeesPage() {
  return (
    <RequirePerm perm="Employees.View">
      <EmployeesContent />
    </RequirePerm>
  );
}

export default EmployeesPage;

function EmployeesContent() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const canManage = usePermission('Employees.Manage');
  const canDelete = usePermission('Employees.Delete');
  const lookups = useLookups();

  const { page, setPage, pageSize, setPageSize, search, debouncedSearch, setSearch, filters, setFilter } =
    usePagedList<{
      departmentId: string;
      designationId: string;
      gradeId: string;
      employeeStatusId: string;
      isActive: string;
    }>({
      departmentId: '',
      designationId: '',
      gradeId: '',
      employeeStatusId: '',
      isActive: 'all',
    });

  const [delTarget, setDelTarget] = useState<EmployeeListDto | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const filterParams = {
    search: debouncedSearch || undefined,
    departmentId: filters.departmentId ? Number(filters.departmentId) : undefined,
    designationId: filters.designationId ? Number(filters.designationId) : undefined,
    gradeId: filters.gradeId ? Number(filters.gradeId) : undefined,
    employeeStatusId: filters.employeeStatusId ? Number(filters.employeeStatusId) : undefined,
    isActive: filters.isActive === 'all' ? undefined : filters.isActive === 'active',
  };

  const q = useQuery({
    queryKey: ['employees', page, pageSize, debouncedSearch, filters],
    queryFn: () =>
      employeeApi
        .getPaged({
          page,
          pageSize,
          ...filterParams,
        })
        .then((r) => r.data!),
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      await employeeApi.exportExcel(filterParams);
    } catch (err) {
      toast.error(apiError(err, 'Failed to export employees'));
    } finally {
      setExporting(false);
    }
  };

  const delMut = useMutation({
    mutationFn: (id: number) => employeeApi.remove(id),
    onSuccess: () => {
      toast.success('Employee deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<EmployeeListDto>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (e) => <code style={{ fontSize: 12 }}>{e.employeeCode}</code>,
    },
    {
      key: 'name',
      header: 'Employee',
      render: (e) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <EmployeeAvatar id={e.id} name={e.fullName} hasPhoto={e.hasPhoto} />
          <div style={{ minWidth: 0 }}>
            <Link to={`/employees/${e.id}`} style={{ fontWeight: 500, color: 'var(--color-ink)', textDecoration: 'none' }}>
              {e.fullName}
            </Link>
            <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.5)' }}>{e.cnic}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (e) => e.departmentName,
    },
    {
      key: 'designation',
      header: 'Designation',
      hideBelow: 'lg',
      render: (e) => e.designationName,
    },
    {
      key: 'grade',
      header: 'Grade',
      hideBelow: 'lg',
      render: (e) => e.gradeName,
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <Badge variant={e.isActive ? 'success' : 'neutral'}>{e.employeeStatusName}</Badge>
        </div>
      ),
    },
    {
      key: 'joiningDate',
      header: 'Joined',
      hideBelow: 'lg',
      render: (e) => fmtDate(e.joiningDate),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (e) => (
        <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end' }}>
          <button type="button" className="ui-icon-btn" title="View Profile" onClick={() => navigate(`/employees/${e.id}`)}>
            <Eye size={15} />
          </button>
          {canManage && (
            <button type="button" className="ui-icon-btn" title="Edit" onClick={() => navigate(`/employees/${e.id}/edit`)}>
              <Edit2 size={14} />
            </button>
          )}
          {canDelete && (
            <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete" onClick={() => setDelTarget(e)}>
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const paged = q.data;
  const rows = paged?.items ?? [];

  return (
    <div className="ui-page">
      <PageHeader
        title="Employees"
        subtitle={paged ? `${paged.totalCount} total employees` : 'Directory and employee records'}
        actions={
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleExport}
              disabled={exporting}
              style={{ padding: '10px 14px', fontSize: 13 }}
            >
              {exporting ? <Spinner size={14} /> : <Download size={15} />}
              Export Excel
            </button>
            {canManage && (
              <>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setImportOpen(true)}
                  style={{ padding: '10px 14px', fontSize: 13 }}
                >
                  <Upload size={15} /> Import
                </button>
                <Link to="/employees/new" className="btn-primary" style={{ padding: '10px 18px', fontSize: 14 }}>
                  <Plus size={16} /> Add Employee
                </Link>
              </>
            )}
          </div>
        }
      />

      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, code or CNIC…" />
        <div className="ui-filter-item">
          <Select value={filters.departmentId} onChange={(e) => setFilter('departmentId', e.target.value)}>
            <option value="">All Departments</option>
            {lookups.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Select value={filters.designationId} onChange={(e) => setFilter('designationId', e.target.value)}>
            <option value="">All Designations</option>
            {lookups.designations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Select value={filters.gradeId} onChange={(e) => setFilter('gradeId', e.target.value)}>
            <option value="">All Grades</option>
            {lookups.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Select value={filters.employeeStatusId} onChange={(e) => setFilter('employeeStatusId', e.target.value)}>
            <option value="">All Emp. Status</option>
            {lookups.statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
        <div className="ui-filter-item">
          <Select value={filters.isActive} onChange={(e) => setFilter('isActive', e.target.value)}>
            <option value="all">Active & Inactive</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </Select>
        </div>
      </FilterBar>

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(e) => e.id}
            loading={q.isLoading}
            mobileCard={(e) => (
              <div className="ui-mobile-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <EmployeeAvatar id={e.id} name={e.fullName} hasPhoto={e.hasPhoto} />
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/employees/${e.id}`} style={{ fontWeight: 600, fontSize: 15, color: 'var(--color-ink)', textDecoration: 'none' }}>
                        {e.fullName}
                      </Link>
                      <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>{e.employeeCode} · {e.departmentName}</div>
                    </div>
                  </div>
                  <Badge variant={e.isActive ? 'success' : 'neutral'}>{e.employeeStatusName}</Badge>
                </div>
                <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                  <span>{e.designationName} · {e.gradeName}</span>
                  <span>Joined {fmtDate(e.joiningDate)}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 4 }}>
                  <button type="button" className="btn-ghost" onClick={() => navigate(`/employees/${e.id}`)} style={{ padding: '6px 12px', fontSize: 13 }}>
                    <Eye size={14} /> Profile
                  </button>
                  {canManage && (
                    <button type="button" className="ui-icon-btn" onClick={() => navigate(`/employees/${e.id}/edit`)}><Edit2 size={14} /></button>
                  )}
                  {canDelete && (
                    <button type="button" className="ui-icon-btn ui-icon-btn-danger" onClick={() => setDelTarget(e)}><Trash2 size={14} /></button>
                  )}
                </div>
              </div>
            )}
          />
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

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete ${delTarget?.fullName}?`}
        message="The employee record will be deactivated and soft-deleted. Employees who have direct reports cannot be deleted."
        confirmLabel="Delete"
        busy={delMut.isPending}
      />

      {importOpen && (
        <ImportEmployeesModal
          onClose={() => setImportOpen(false)}
          onImported={() => {
            qc.invalidateQueries({ queryKey: ['employees'] });
            setImportOpen(false);
          }}
        />
      )}
    </div>
  );
}

interface ImportValidationResult {
  totalRows: number;
  validRows: number;
  createdCount: number;
  errors: Array<{ rowNumber: number; field: string; message: string }>;
}

function ImportEmployeesModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [downloadingTpl, setDownloadingTpl] = useState(false);
  const [result, setResult] = useState<ImportValidationResult | null>(null);

  const validateMut = useMutation({
    mutationFn: () => employeeApi.importExcel(file!, true).then((r) => r.data!),
    onSuccess: (res) => setResult(res),
    onError: (err) => toast.error(apiError(err, 'Validation failed')),
  });

  const commitMut = useMutation({
    mutationFn: () => employeeApi.importExcel(file!, false).then((r) => r.data!),
    onSuccess: (res) => {
      if (res.errors.length > 0) {
        setResult(res);
        toast.error('Import stopped because validation errors were found');
        return;
      }
      toast.success(`Imported ${res.createdCount} employees`);
      onImported();
    },
    onError: (err) => toast.error(apiError(err, 'Import failed')),
  });

  const handleDownloadTemplate = async () => {
    setDownloadingTpl(true);
    try {
      await employeeApi.downloadImportTemplate();
    } catch (err) {
      toast.error(apiError(err, 'Failed to download template'));
    } finally {
      setDownloadingTpl(false);
    }
  };

  const canCommit =
    !!file && !!result && result.errors.length === 0 && result.validRows > 0 && !commitMut.isPending;

  return (
    <Modal
      open
      onClose={onClose}
      title="Import Employees from Excel"
      subtitle="Validate all rows first before committing to the database"
      size="lg"
      icon={<FileSpreadsheet size={16} />}
      footer={
        <>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            style={{ padding: '8px 16px', fontSize: 14 }}
          >
            Close
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={!file || validateMut.isPending}
            onClick={() => validateMut.mutate()}
            style={{ padding: '8px 16px', fontSize: 14 }}
          >
            {validateMut.isPending && <Spinner size={14} />}
            Validate
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!canCommit}
            onClick={() => commitMut.mutate()}
            style={{ padding: '8px 18px', fontSize: 14 }}
          >
            {commitMut.isPending && <Spinner size={14} />}
            Import {result && result.errors.length === 0 ? `${result.validRows} employees` : 'employees'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            padding: 12,
            borderRadius: 'var(--radius-lg)',
            background: 'var(--color-linen)',
          }}
        >
          <span style={{ fontSize: 13 }}>
            1. Download the Excel template with valid lookup names (departments, designations, grades, statuses).
          </span>
          <button
            type="button"
            className="btn-ghost"
            onClick={handleDownloadTemplate}
            disabled={downloadingTpl}
            style={{ padding: '6px 12px', fontSize: 12 }}
          >
            {downloadingTpl ? <Spinner size={13} /> : <Download size={14} />}
            Download Template
          </button>
        </div>

        <div>
          <label className="ui-label" style={{ display: 'block', marginBottom: 6 }}>
            2. Choose populated workbook (.xlsx)
          </label>
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              setResult(null);
            }}
            style={{ fontSize: 13, width: '100%' }}
          />
        </div>

        {result && (
          result.errors.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#dc2626' }}>
                {result.errors.length} validation error{result.errors.length === 1 ? '' : 's'} across {result.totalRows} rows
              </div>
              <div style={{ maxHeight: 240, overflowY: 'auto', overflowX: 'auto', border: '1px solid rgba(18,23,24,0.1)', borderRadius: 8 }}>
                <table className="ui-table" style={{ minWidth: 420 }}>
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Field</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.errors.map((err, i) => (
                      <tr key={`${err.rowNumber}-${err.field}-${i}`}>
                        <td>{err.rowNumber}</td>
                        <td style={{ fontWeight: 500 }}>{err.field}</td>
                        <td>{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: 12,
                borderRadius: 8,
                background: 'rgba(22, 163, 74, 0.1)',
                border: '1px solid rgba(22, 163, 74, 0.25)',
                color: '#15803d',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              Validation passed: {result.validRows} valid row{result.validRows === 1 ? '' : 's'} ready to import.
            </div>
          )
        )}
      </div>
    </Modal>
  );
}
