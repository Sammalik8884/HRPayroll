import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Calendar, Camera, Clock, DollarSign, Download, Edit2, FileText,
  KeyRound, Network, Play, Plus, RotateCcw, Sliders, Trash2, Upload, Users, Wallet,
} from 'lucide-react';
import {
  PageHeader, Tabs, Badge, DataTable, Modal, ConfirmDialog, Field, FilterBar, Input, Select,
  FormGrid, StatCards, ErrorState, Skeleton, EmptyState, RequirePerm, Spinner, type Column,
} from '@/components/ui';
import { AttendanceCalendarView } from '@/components/attendance/AttendanceCalendarView';
import { usePermission } from '@/hooks/usePermission';
import { useAuthImage } from '@/hooks/useAuthImage';
import {
  employeeApi, type EmployeeDetailsDto, type EmployeeDocumentDto,
  type SalaryIncrementDto, type EmployeeReferenceDto,
} from '@/services/employeeApi';
import { hierarchyApi } from '@/services/hierarchyApi';
import { leaveApi } from '@/services/leaveApi';
import { loanAdvanceApi } from '@/services/loanAdvanceApi';
import {
  payrollApi,
  type PayslipDto,
  type ResolvedComponentDto,
  type ResolvedFundAmountDto,
} from '@/services/payrollApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate, fmtDateInput, fmtMoneyExact } from '@/utils/format';
import { downloadFile } from '@/utils/download';

export default function EmployeeProfilePage() {
  return (
    <RequirePerm perm="Employees.View">
      <EmployeeProfileContent />
    </RequirePerm>
  );
}

function EmployeeProfileContent() {
  const { id } = useParams();
  const employeeId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const canManageEmp = usePermission('Employees.Manage');
  const canManageDocs = usePermission('Documents.Manage');
  const canManageSalary = usePermission('Salary.Manage');
  const canManageUsers = usePermission('Users.Manage');
  const canManageHierarchy = usePermission('Hierarchy.Manage');
  const canViewAttendance = usePermission('Attendance.View');
  const canViewLeaves = usePermission('Leave.View');
  const canViewLoans = usePermission('Loans.View');
  const canViewPayroll = usePermission('Payroll.View');
  const canManagePayrollSetup = usePermission('PayrollSetup.Manage');

  const [tab, setTab] = useState('overview');
  const [photoRev, setPhotoRev] = useState(0);
  const [loginModal, setLoginModal] = useState(false);

  const q = useQuery({
    queryKey: ['employee', employeeId],
    queryFn: () => employeeApi.getById(employeeId).then((r) => r.data!),
    enabled: Number.isFinite(employeeId),
  });

  const photoSrc = useAuthImage(q.data?.hasPhoto ? `/employees/${employeeId}/photo` : null, photoRev);

  const photoMut = useMutation({
    mutationFn: (file: File) => employeeApi.uploadPhoto(employeeId, file),
    onSuccess: () => {
      toast.success('Photo updated');
      setPhotoRev((v) => v + 1);
      qc.invalidateQueries({ queryKey: ['employee', employeeId] });
      qc.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  if (q.isLoading) {
    return (
      <div className="ui-page">
        <Skeleton height={48} />
        <Skeleton height={160} />
      </div>
    );
  }

  if (q.isError || !q.data) {
    return <ErrorState message={apiError(q.error, 'Employee not found')} onRetry={() => q.refetch()} />;
  }

  const emp = q.data;
  const initials = `${emp.firstName[0] ?? ''}${emp.lastName[0] ?? ''}`.toUpperCase();

  return (
    <div className="ui-page">
      <PageHeader
        title={emp.fullName}
        subtitle={`${emp.employeeCode} · ${emp.designationName} · ${emp.departmentName}`}
        actions={
          <>
            <button type="button" className="btn-ghost" onClick={() => navigate('/employees')} style={{ padding: '9px 14px', fontSize: 14 }}>
              <ArrowLeft size={15} /> Directory
            </button>
            {canManageUsers && !emp.userId && (
              <button type="button" className="btn-ghost" onClick={() => setLoginModal(true)} style={{ padding: '9px 14px', fontSize: 14 }}>
                <KeyRound size={15} /> Create Login
              </button>
            )}
            {canManageEmp && (
              <Link to={`/employees/${emp.id}/edit`} className="btn-primary" style={{ padding: '9px 16px', fontSize: 14 }}>
                <Edit2 size={15} /> Edit
              </Link>
            )}
          </>
        }
      />

      {/* Header Profile Card */}
      <div className="card" style={{ padding: 20, display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
        <div style={{ position: 'relative', flexShrink: 0 }}>
          {photoSrc ? (
            <img
              src={photoSrc}
              alt={emp.fullName}
              style={{ width: 76, height: 76, borderRadius: 'var(--radius-xl)', objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: 'var(--radius-xl)',
                background: 'var(--color-apricot)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 24,
                fontWeight: 700,
                color: 'var(--color-ink)',
              }}
            >
              {initials}
            </div>
          )}
          {canManageEmp && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) photoMut.mutate(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                title="Upload Photo"
                disabled={photoMut.isPending}
                onClick={() => fileRef.current?.click()}
                className="ui-icon-btn"
                style={{ position: 'absolute', right: -8, bottom: -8, borderRadius: '50%', minWidth: 32, minHeight: 32 }}
              >
                {photoMut.isPending ? <Spinner size={13} /> : <Camera size={13} />}
              </button>
            </>
          )}
        </div>

        <div style={{ flex: '1 1 240px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
            <Badge variant={emp.isActive ? 'success' : 'neutral'}>{emp.isActive ? 'Active' : 'Inactive'}</Badge>
            <Badge variant="info">{emp.employeeStatusName}</Badge>
            <Badge variant="neutral">{emp.gradeName}</Badge>
            {emp.userId && <Badge variant="success">Login Linked</Badge>}
          </div>
          <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.65)', display: 'flex', flexWrap: 'wrap', gap: '4px 18px' }}>
            <span>Joined: <strong>{fmtDate(emp.joiningDate)}</strong></span>
            <span>Service: <strong>{emp.serviceYears} yrs</strong></span>
            <span>Manager: <strong>{emp.reportingManagerName ?? 'None'}</strong></span>
            <span>Basic: <strong>{fmtMoneyExact(emp.basicSalary)}</strong></span>
          </div>
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'overview', label: 'Overview', icon: <Users size={15} /> },
          { key: 'documents', label: 'Documents', icon: <FileText size={15} /> },
          { key: 'salary', label: 'Salary & Increments', icon: <DollarSign size={15} /> },
          { key: 'references', label: 'References', icon: <Users size={15} /> },
          { key: 'reporting', label: 'Reporting & Privileges', icon: <Network size={15} /> },
          ...(canViewAttendance ? [{ key: 'attendance', label: 'Attendance', icon: <Clock size={15} /> }] : []),
          ...(canViewLeaves ? [{ key: 'leaves', label: 'Leaves', icon: <Calendar size={15} /> }] : []),
          { key: 'loans', label: 'Loans & Advances', icon: <Wallet size={15} /> },
          ...(canViewPayroll ? [{ key: 'structure', label: 'Salary Structure', icon: <Sliders size={15} /> }] : []),
        ]}
      />

      {tab === 'overview' && <OverviewTab emp={emp} />}
      {tab === 'documents' && <DocumentsTab employeeId={employeeId} canManage={canManageDocs} />}
      {tab === 'salary' && <SalaryTab employeeId={employeeId} canManage={canManageSalary} />}
      {tab === 'references' && <ReferencesTab employeeId={employeeId} canManage={canManageEmp} />}
      {tab === 'reporting' && <ReportingTab employeeId={employeeId} canManage={canManageHierarchy} />}
      {tab === 'attendance' && canViewAttendance && <EmployeeAttendanceTab employeeId={employeeId} />}
      {tab === 'leaves' && canViewLeaves && <EmployeeLeavesTab employeeId={employeeId} />}
      {tab === 'loans' && <EmployeeLoansAdvancesTab employeeId={employeeId} canViewLoans={canViewLoans} />}
      {tab === 'structure' && canViewPayroll && (
        <SalaryStructureTab
          employeeId={employeeId}
          basicSalary={emp.basicSalary}
          canManageSetup={canManagePayrollSetup}
        />
      )}

      {loginModal && <CreateLoginModal employee={emp} onClose={() => setLoginModal(false)} />}
    </div>
  );
}

function OverviewTab({ emp }: { emp: EmployeeDetailsDto }) {
  const blocks: { title: string; rows: Array<[string, string | null | undefined]> }[] = [
    {
      title: 'Personal',
      rows: [
        ['Father Name', emp.fatherName],
        ['CNIC', emp.cnic],
        ['CNIC Expiry', fmtDate(emp.cnicExpiry)],
        ['Date of Birth', fmtDate(emp.dateOfBirth)],
        ['Gender', emp.gender],
        ['Blood Group', emp.bloodGroup],
        ['Marital Status', emp.maritalStatus],
      ],
    },
    {
      title: 'Contact & Emergency',
      rows: [
        ['Personal Email', emp.personalEmail],
        ['Personal Phone', emp.personalPhone],
        ['Emergency Contact', emp.emergencyContactName],
        ['Emergency Phone', emp.emergencyContactPhone],
        ['Current Address', emp.currentAddress],
        ['Permanent Address', emp.permanentAddress],
      ],
    },
    {
      title: 'Organization & Banking',
      rows: [
        ['Department', emp.departmentName],
        ['Section', emp.sectionName],
        ['Designation', emp.designationName],
        ['Grade', emp.gradeName],
        ['Shift', emp.shiftName],
        ['Confirmation Date', fmtDate(emp.confirmationDate)],
        ['Bank Name', emp.bankName],
        ['Account Number', emp.bankAccountNumber],
        ['IBAN', emp.iban],
        ['Branch Code', emp.bankBranchCode],
        ['Tax / NTN', emp.taxNumber],
      ],
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 16 }}>
      {blocks.map((b) => (
        <div key={b.title} className="card" style={{ padding: 18 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>{b.title}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {b.rows.map(([label, val]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, borderBottom: '1px solid rgba(18,23,24,0.06)', paddingBottom: 6 }}>
                <span style={{ color: 'rgba(18,23,24,0.5)' }}>{label}</span>
                <span style={{ fontWeight: 500, textAlign: 'right', wordBreak: 'break-word' }}>{val || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function DocumentsTab({ employeeId, canManage }: { employeeId: number; canManage: boolean }) {
  const qc = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<EmployeeDocumentDto | null>(null);

  const q = useQuery({
    queryKey: ['employee-docs', employeeId],
    queryFn: () => employeeApi.getDocuments(employeeId).then((r) => r.data ?? []),
  });

  const delMut = useMutation({
    mutationFn: (docId: number) => employeeApi.deleteDocument(employeeId, docId),
    onSuccess: () => {
      toast.success('Document deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['employee-docs', employeeId] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const handleDownload = async (doc: EmployeeDocumentDto) => {
    try {
      await downloadFile(`/employees/${employeeId}/documents/${doc.id}/download`, undefined, doc.fileName);
    } catch (err) {
      toast.error(apiError(err, 'Download failed'));
    }
  };

  const columns: Column<EmployeeDocumentDto>[] = [
    { key: 'type', header: 'Type', render: (d) => <Badge variant="info">{d.documentType}</Badge> },
    { key: 'file', header: 'File Name', render: (d) => <span style={{ fontWeight: 500 }}>{d.fileName}</span> },
    { key: 'size', header: 'Size', hideBelow: 'md', render: (d) => `${(d.sizeBytes / 1024).toFixed(1)} KB` },
    { key: 'expiry', header: 'Expiry', hideBelow: 'lg', render: (d) => fmtDate(d.expiryDate) },
    { key: 'uploaded', header: 'Uploaded', hideBelow: 'lg', render: (d) => fmtDate(d.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (d) => (
        <div style={{ display: 'inline-flex', gap: 6 }}>
          <button type="button" className="ui-icon-btn" title="Download" onClick={() => handleDownload(d)}>
            <Download size={14} />
          </button>
          {canManage && (
            <button type="button" className="ui-icon-btn ui-icon-btn-danger" title="Delete" onClick={() => setDelTarget(d)}>
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {canManage && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn-primary" onClick={() => setUploadOpen(true)} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Upload size={15} /> Upload Document
          </button>
        </div>
      )}

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <DataTable columns={columns} data={q.data ?? []} rowKey={(d) => d.id} loading={q.isLoading} />
      )}

      {uploadOpen && <UploadDocModal employeeId={employeeId} onClose={() => setUploadOpen(false)} />}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete "${delTarget?.fileName}"?`}
        message="This removes the uploaded document permanently."
        busy={delMut.isPending}
      />
    </div>
  );
}

function UploadDocModal({ employeeId, onClose }: { employeeId: number; onClose: () => void }) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('CNIC');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');

  const mut = useMutation({
    mutationFn: () => employeeApi.uploadDocument(employeeId, { file: file!, documentType, expiryDate: expiryDate || undefined, notes: notes || undefined }),
    onSuccess: () => {
      toast.success('Document uploaded');
      qc.invalidateQueries({ queryKey: ['employee-docs', employeeId] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Upload Document"
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || !file} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Upload
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Document Type" required>
          <Select value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
            <option value="CNIC">CNIC</option>
            <option value="Contract">Employment Contract</option>
            <option value="Degree">Degree / Certificate</option>
            <option value="Resume">Resume / CV</option>
            <option value="ExperienceLetter">Experience Letter</option>
            <option value="Other">Other</option>
          </Select>
        </Field>
        <Field label="File" required hint="PDF, JPG, PNG, DOC, DOCX up to 10 MB">
          <Input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
        <Field label="Expiry Date (optional)">
          <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
        </Field>
        <Field label="Notes">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

function SalaryTab({ employeeId, canManage }: { employeeId: number; canManage: boolean }) {
  const [incOpen, setIncOpen] = useState(false);

  const curQ = useQuery({
    queryKey: ['employee-salary-current', employeeId],
    queryFn: () => employeeApi.getCurrentSalary(employeeId).then((r) => r.data!),
  });

  const histQ = useQuery({
    queryKey: ['employee-salary-history', employeeId],
    queryFn: () => employeeApi.getSalaryHistory(employeeId).then((r) => r.data ?? []),
  });

  const columns: Column<SalaryIncrementDto>[] = [
    { key: 'effective', header: 'Effective Date', render: (s) => fmtDate(s.effectiveDate) },
    { key: 'old', header: 'Previous Basic', align: 'right', render: (s) => fmtMoneyExact(s.oldBasicSalary) },
    { key: 'new', header: 'New Basic', align: 'right', render: (s) => <strong>{fmtMoneyExact(s.newBasicSalary)}</strong> },
    { key: 'reason', header: 'Reason', render: (s) => s.reason || '—' },
    { key: 'recorded', header: 'Recorded', hideBelow: 'lg', render: (s) => fmtDate(s.createdAt) },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <StatCards
        items={[
          { key: 'cur', label: 'Current Basic Salary', value: fmtMoneyExact(curQ.data?.currentBasicSalary ?? 0), sub: curQ.data?.effectiveDate ? `Effective ${fmtDate(curQ.data.effectiveDate)}` : undefined },
          { key: 'cnt', label: 'Increment Records', value: histQ.data?.length ?? 0, sub: 'Append-only audit trail' },
        ]}
      />

      {canManage && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn-primary" onClick={() => setIncOpen(true)} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Record Increment
          </button>
        </div>
      )}

      {histQ.isError ? (
        <ErrorState message={apiError(histQ.error)} onRetry={() => histQ.refetch()} />
      ) : (
        <DataTable columns={columns} data={histQ.data ?? []} rowKey={(s) => s.id} loading={histQ.isLoading} />
      )}

      {incOpen && (
        <IncrementModal
          employeeId={employeeId}
          currentBasic={curQ.data?.currentBasicSalary ?? 0}
          onClose={() => setIncOpen(false)}
        />
      )}
    </div>
  );
}

function IncrementModal({ employeeId, currentBasic, onClose }: { employeeId: number; currentBasic: number; onClose: () => void }) {
  const qc = useQueryClient();
  const [newBasic, setNewBasic] = useState(String(currentBasic));
  const [effectiveDate, setEffectiveDate] = useState(fmtDateInput(new Date()));
  const [reason, setReason] = useState('');

  const mut = useMutation({
    mutationFn: () => employeeApi.createIncrement(employeeId, { newBasicSalary: Number(newBasic), effectiveDate, reason: reason || undefined }),
    onSuccess: () => {
      toast.success('Salary increment recorded');
      qc.invalidateQueries({ queryKey: ['employee-salary-current', employeeId] });
      qc.invalidateQueries({ queryKey: ['employee-salary-history', employeeId] });
      qc.invalidateQueries({ queryKey: ['employee', employeeId] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Record Salary Increment"
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || Number(newBasic) <= 0} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save Increment
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="New Basic Salary (PKR)" required>
          <Input type="number" step="0.01" min="1" value={newBasic} onChange={(e) => setNewBasic(e.target.value)} />
        </Field>
        <Field label="Effective Date" required>
          <Input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
        </Field>
        <Field label="Reason">
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Annual appraisal 2026" />
        </Field>
      </div>
    </Modal>
  );
}

function ReferencesTab({ employeeId, canManage }: { employeeId: number; canManage: boolean }) {
  const qc = useQueryClient();
  const [modal, setModal] = useState<'create' | EmployeeReferenceDto | null>(null);
  const [delTarget, setDelTarget] = useState<EmployeeReferenceDto | null>(null);

  const q = useQuery({
    queryKey: ['employee-refs', employeeId],
    queryFn: () => employeeApi.getReferences(employeeId).then((r) => r.data ?? []),
  });

  const delMut = useMutation({
    mutationFn: (refId: number) => employeeApi.deleteReference(employeeId, refId),
    onSuccess: () => {
      toast.success('Reference deleted');
      setDelTarget(null);
      qc.invalidateQueries({ queryKey: ['employee-refs', employeeId] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const columns: Column<EmployeeReferenceDto>[] = [
    { key: 'name', header: 'Name', render: (r) => <span style={{ fontWeight: 500 }}>{r.name}</span> },
    { key: 'rel', header: 'Relationship', render: (r) => r.relationship },
    { key: 'org', header: 'Organization', hideBelow: 'md', render: (r) => r.organization || '—' },
    { key: 'phone', header: 'Phone', render: (r) => r.phone || '—' },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: 'Actions',
            align: 'right' as const,
            render: (r: EmployeeReferenceDto) => (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <button type="button" className="ui-icon-btn" onClick={() => setModal(r)}><Edit2 size={14} /></button>
                <button type="button" className="ui-icon-btn ui-icon-btn-danger" onClick={() => setDelTarget(r)}><Trash2 size={14} /></button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {canManage && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn-primary" onClick={() => setModal('create')} style={{ padding: '9px 16px', fontSize: 14 }}>
            <Plus size={15} /> Add Reference
          </button>
        </div>
      )}

      {q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <DataTable columns={columns} data={q.data ?? []} rowKey={(r) => r.id} loading={q.isLoading} />
      )}

      {modal && <ReferenceModal employeeId={employeeId} initial={modal === 'create' ? undefined : modal} onClose={() => setModal(null)} />}
      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && delMut.mutate(delTarget.id)}
        title={`Delete reference "${delTarget?.name}"?`}
        message="This reference contact will be removed."
        busy={delMut.isPending}
      />
    </div>
  );
}

function ReferenceModal({ employeeId, initial, onClose }: { employeeId: number; initial?: EmployeeReferenceDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [relationship, setRelationship] = useState(initial?.relationship ?? '');
  const [organization, setOrganization] = useState(initial?.organization ?? '');
  const [designation, setDesignation] = useState(initial?.designation ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        name,
        relationship,
        organization: organization || null,
        designation: designation || null,
        phone: phone || null,
        email: email || null,
        notes: notes || null,
      };
      return initial
        ? employeeApi.updateReference(employeeId, initial.id, payload)
        : employeeApi.createReference(employeeId, payload);
    },
    onSuccess: () => {
      toast.success(initial ? 'Reference updated' : 'Reference added');
      qc.invalidateQueries({ queryKey: ['employee-refs', employeeId] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Edit Reference' : 'Add Reference'}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || !name.trim() || !relationship.trim()} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Save
          </button>
        </>
      }
    >
      <FormGrid cols={2}>
        <Field label="Name" required><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Relationship" required><Input value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="Former Manager / Colleague" /></Field>
        <Field label="Organization"><Input value={organization} onChange={(e) => setOrganization(e.target.value)} /></Field>
        <Field label="Designation"><Input value={designation} onChange={(e) => setDesignation(e.target.value)} /></Field>
        <Field label="Phone"><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Notes"><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </FormGrid>
    </Modal>
  );
}

function ReportingTab({ employeeId, canManage }: { employeeId: number; canManage: boolean }) {
  const qc = useQueryClient();

  const managersQ = useQuery({
    queryKey: ['hierarchy-managers', employeeId],
    queryFn: () => hierarchyApi.getManagers(employeeId).then((r) => r.data ?? []),
  });

  const reportsQ = useQuery({
    queryKey: ['hierarchy-direct', employeeId],
    queryFn: () => hierarchyApi.getDirectReports(employeeId).then((r) => r.data ?? []),
  });

  const privQ = useQuery({
    queryKey: ['hierarchy-priv', employeeId],
    queryFn: () => hierarchyApi.getPrivilege(employeeId).then((r) => r.data!),
  });

  const privMut = useMutation({
    mutationFn: (next: { canApproveLeave: boolean; canApproveAdvance: boolean; canApproveLoan: boolean }) =>
      hierarchyApi.setPrivilege(employeeId, next),
    onSuccess: () => {
      toast.success('Approval privileges updated');
      qc.invalidateQueries({ queryKey: ['hierarchy-priv', employeeId] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const priv = privQ.data;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 16 }}>
      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Manager Chain (Upward)</h3>
        {managersQ.isLoading ? <Skeleton height={80} /> : (managersQ.data ?? []).length === 0 ? (
          <EmptyState title="Top level" description="No reporting manager assigned." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(managersQ.data ?? []).map((m) => (
              <Link
                key={m.id}
                to={`/employees/${m.id}`}
                style={{ padding: '10px 12px', borderRadius: 'var(--radius-lg)', background: 'var(--color-linen)', textDecoration: 'none', color: 'var(--color-ink)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>{m.employeeCode} · {m.designation}</div>
                </div>
                <Badge variant="neutral">Level {m.level}</Badge>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
          Direct Reports ({reportsQ.data?.length ?? 0})
        </h3>
        {reportsQ.isLoading ? <Skeleton height={80} /> : (reportsQ.data ?? []).length === 0 ? (
          <EmptyState title="No direct reports" description="No employees currently report directly here." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(reportsQ.data ?? []).map((r) => (
              <Link
                key={r.id}
                to={`/employees/${r.id}`}
                style={{ padding: '10px 12px', borderRadius: 'var(--radius-lg)', background: 'var(--color-linen)', textDecoration: 'none', color: 'var(--color-ink)' }}
              >
                <div style={{ fontWeight: 500, fontSize: 14 }}>{r.fullName}</div>
                <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>{r.employeeCode} · {r.designationName} · {r.departmentName}</div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Hierarchy Approval Privileges</h3>
        {priv && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(
              [
                ['canApproveLeave', 'Can Approve Leave Requests'],
                ['canApproveAdvance', 'Can Approve Salary Advances'],
                ['canApproveLoan', 'Can Approve Employee Loans'],
              ] as const
            ).map(([field, label]) => (
              <label
                key={field}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-lg)',
                  background: 'var(--color-linen)',
                  fontSize: 14,
                  cursor: canManage ? 'pointer' : 'default',
                }}
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  disabled={!canManage || privMut.isPending}
                  checked={priv[field]}
                  onChange={(e) =>
                    privMut.mutate({
                      canApproveLeave: field === 'canApproveLeave' ? e.target.checked : priv.canApproveLeave,
                      canApproveAdvance: field === 'canApproveAdvance' ? e.target.checked : priv.canApproveAdvance,
                      canApproveLoan: field === 'canApproveLoan' ? e.target.checked : priv.canApproveLoan,
                    })
                  }
                />
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CreateLoginModal({ employee, onClose }: { employee: EmployeeDetailsDto; onClose: () => void }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState(employee.personalEmail ?? '');
  const [password, setPassword] = useState('');

  const mut = useMutation({
    mutationFn: () => employeeApi.createLogin(employee.id, { email, password }),
    onSuccess: () => {
      toast.success('Login account created and linked');
      qc.invalidateQueries({ queryKey: ['employee', employee.id] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Create Login · ${employee.fullName}`}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px', fontSize: 14 }}>Cancel</button>
          <button type="button" className="btn-primary" disabled={mut.isPending || !email.trim() || password.length < 8} onClick={() => mut.mutate()} style={{ padding: '8px 18px', fontSize: 14 }}>
            {mut.isPending && <Spinner size={14} />} Create Login
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Login Email" required><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password" required hint="Minimum 8 characters"><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function EmployeeAttendanceTab({ employeeId }: { employeeId: number }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  return (
    <AttendanceCalendarView
      employeeId={employeeId}
      year={year}
      month={month}
      onMonthChange={(y, m) => {
        setYear(y);
        setMonth(m);
      }}
    />
  );
}

function EmployeeLeavesTab({ employeeId }: { employeeId: number }) {
  const year = new Date().getFullYear();

  const balQ = useQuery({
    queryKey: ['employee-leave-balance', employeeId, year],
    queryFn: () => leaveApi.getBalance(employeeId, year).then((r) => r.data!),
  });

  const listQ = useQuery({
    queryKey: ['employee-leaves', employeeId],
    queryFn: () =>
      leaveApi.getPaged({ page: 1, pageSize: 50, employeeId }).then((r) => r.data!),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {balQ.isLoading ? (
        <Skeleton height={86} />
      ) : balQ.data ? (
        <StatCards
          items={balQ.data.balances.map((b) => ({
            key: String(b.leaveTypeId),
            label: b.leaveTypeName,
            value: `${b.remaining} / ${b.totalEntitled}`,
            sub: `Used: ${b.used} · Pending: ${b.pending}`,
          }))}
        />
      ) : null}

      {listQ.isError ? (
        <ErrorState message={apiError(listQ.error)} onRetry={() => listQ.refetch()} />
      ) : (
        <DataTable
          columns={[
            { key: 'type', header: 'Leave Type', render: (r) => r.leaveTypeName },
            {
              key: 'period',
              header: 'Dates',
              render: (r) => `${fmtDate(r.startDate)} → ${fmtDate(r.endDate)} (${r.totalDays}d)`,
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => (
                <Badge
                  variant={
                    r.status === 'Approved'
                      ? 'success'
                      : r.status === 'Pending'
                      ? 'warning'
                      : r.status === 'Rejected'
                      ? 'error'
                      : 'neutral'
                  }
                >
                  {r.status}
                </Badge>
              ),
            },
            { key: 'reason', header: 'Notes', render: (r) => r.rejectionReason || r.reason || '—' },
          ]}
          data={listQ.data?.items ?? []}
          rowKey={(r) => r.id}
          loading={listQ.isLoading}
          emptyTitle="No leave history"
          emptyDescription="This employee has not applied for any leaves yet."
        />
      )}
    </div>
  );
}

function EmployeeLoansAdvancesTab({
  employeeId,
  canViewLoans,
}: {
  employeeId: number;
  canViewLoans: boolean;
}) {
  const loansQ = useQuery({
    queryKey: ['employee-loans', employeeId],
    queryFn: () => loanAdvanceApi.getEmployeeLoans(employeeId).then((r) => r.data ?? []),
    enabled: canViewLoans,
  });

  const advQ = useQuery({
    queryKey: ['employee-advances', employeeId],
    queryFn: () => loanAdvanceApi.getEmployeeAdvances(employeeId).then((r) => r.data ?? []),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {canViewLoans && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ fontSize: 16, fontWeight: 500 }}>Loans</h3>
          {loansQ.isError ? (
            <ErrorState message={apiError(loansQ.error)} onRetry={() => loansQ.refetch()} />
          ) : (
            <DataTable
              columns={[
                { key: 'issue', header: 'Issue Date', render: (r) => fmtDate(r.issueDate) },
                {
                  key: 'principal',
                  header: 'Principal',
                  align: 'right',
                  render: (r) => fmtMoneyExact(r.loanAmount),
                },
                {
                  key: 'rem',
                  header: 'Remaining',
                  align: 'right',
                  render: (r) => fmtMoneyExact(r.remainingBalance),
                },
                {
                  key: 'inst',
                  header: 'Installments',
                  render: (r) => `${r.totalInstallments - r.remainingInstallments} / ${r.totalInstallments}`,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (r) => (
                    <Badge
                      variant={
                        r.status === 'Closed'
                          ? 'success'
                          : r.status === 'EarlyClosed'
                          ? 'info'
                          : 'warning'
                      }
                    >
                      {r.status}
                    </Badge>
                  ),
                },
              ]}
              data={loansQ.data ?? []}
              rowKey={(r) => r.id}
              loading={loansQ.isLoading}
              emptyTitle="No loans"
              emptyDescription="This employee has no loan history."
            />
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 16, fontWeight: 500 }}>Salary Advances</h3>
        {advQ.isError ? (
          <ErrorState message={apiError(advQ.error)} onRetry={() => advQ.refetch()} />
        ) : (
          <DataTable
            columns={[
              { key: 'req', header: 'Requested', render: (r) => fmtDate(r.requestDate) },
              {
                key: 'amt',
                header: 'Amount',
                align: 'right',
                render: (r) => fmtMoneyExact(r.amount),
              },
              {
                key: 'rec',
                header: 'Recovery Month',
                render: (r) => fmtDate(r.recoveryMonth),
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <Badge
                    variant={
                      r.status === 'Recovered'
                        ? 'success'
                        : r.status === 'Approved'
                        ? 'info'
                        : r.status === 'Pending'
                        ? 'warning'
                        : 'error'
                    }
                  >
                    {r.status}
                  </Badge>
                ),
              },
            ]}
            data={advQ.data ?? []}
            rowKey={(r) => r.id}
            loading={advQ.isLoading}
            emptyTitle="No advances"
            emptyDescription="This employee has no salary advance history."
          />
        )}
      </div>
    </div>
  );
}

function SalaryStructureTab({
  employeeId,
  basicSalary,
  canManageSetup,
}: {
  employeeId: number;
  basicSalary: number;
  canManageSetup: boolean;
}) {
  const qc = useQueryClient();
  const now = new Date();
  const [ym, setYm] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );
  const [year, month] = ym.split('-').map(Number);

  const [compOverride, setCompOverride] = useState<{
    kind: 'allowance' | 'deduction';
    item: ResolvedComponentDto;
  } | null>(null);
  const [fundOverride, setFundOverride] = useState<ResolvedFundAmountDto | null>(null);
  const [basicSim, setBasicSim] = useState(String(basicSalary));
  const [simResult, setSimResult] = useState<PayslipDto | null>(null);

  const q = useQuery({
    queryKey: ['salary-structure', employeeId, year, month],
    queryFn: () => payrollApi.getSalaryStructure(employeeId, year!, month!).then((r) => r.data!),
    enabled: !!year && !!month,
  });

  const revertCompMut = useMutation({
    mutationFn: ({ kind, id }: { kind: 'allowance' | 'deduction'; id: number }) =>
      kind === 'allowance'
        ? payrollApi.deleteAllowanceOverride(employeeId, id)
        : payrollApi.deleteDeductionOverride(employeeId, id),
    onSuccess: () => {
      toast.success('Reverted override to grade default');
      qc.invalidateQueries({ queryKey: ['salary-structure', employeeId] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const revertFundMut = useMutation({
    mutationFn: (fundId: number) => payrollApi.deleteFundOverride(employeeId, fundId),
    onSuccess: () => {
      toast.success('Reverted fund override to grade default');
      qc.invalidateQueries({ queryKey: ['salary-structure', employeeId] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const simMut = useMutation({
    mutationFn: () =>
      payrollApi.simulate({
        employeeId,
        year: year!,
        month: month!,
        basicSalaryOverride: basicSim ? Number(basicSim) : null,
      }),
    onSuccess: (res) => setSimResult(res.data ?? null),
    onError: (err) => toast.error(apiError(err)),
  });

  const renderCompCols = (kind: 'allowance' | 'deduction'): Column<ResolvedComponentDto>[] => [
    {
      key: 'name',
      header: kind === 'allowance' ? 'Allowance' : 'Deduction',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <strong>{r.name}</strong>
          {r.isOverridden && <Badge variant="info">Customized</Badge>}
        </div>
      ),
    },
    {
      key: 'grade',
      header: 'Grade Default',
      align: 'right',
      render: (r) => (r.gradeAmount !== null && r.gradeAmount !== undefined ? fmtMoneyExact(r.gradeAmount) : '—'),
    },
    {
      key: 'override',
      header: 'Emp Override',
      align: 'right',
      hideBelow: 'md',
      render: (r) =>
        r.overrideAmount !== null && r.overrideAmount !== undefined
          ? fmtMoneyExact(r.overrideAmount)
          : '—',
    },
    {
      key: 'month',
      header: 'Month Add',
      align: 'right',
      hideBelow: 'md',
      render: (r) =>
        r.monthAmount !== null && r.monthAmount !== undefined ? fmtMoneyExact(r.monthAmount) : '—',
    },
    {
      key: 'final',
      header: 'Final',
      align: 'right',
      render: (r) => <strong>{fmtMoneyExact(r.finalAmount)}</strong>,
    },
    ...(canManageSetup
      ? [
          {
            key: 'actions',
            header: 'Override',
            align: 'right' as const,
            render: (r: ResolvedComponentDto) => (
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setCompOverride({ kind, item: r })}
                  style={{ padding: '4px 9px', fontSize: 12 }}
                >
                  Set
                </button>
                {r.isOverridden && (
                  <button
                    type="button"
                    className="ui-icon-btn"
                    title="Revert to Grade Default"
                    onClick={() => revertCompMut.mutate({ kind, id: r.componentId })}
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  const st = q.data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <FilterBar>
        <div className="ui-filter-item">
          <Input
            type="month"
            aria-label="Structure Month"
            value={ym}
            onChange={(e) => {
              setYm(e.target.value);
              setSimResult(null);
            }}
          />
        </div>
      </FilterBar>

      {q.isLoading ? (
        <Skeleton height={180} />
      ) : q.isError || !st ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <>
          <StatCards
            items={[
              { key: 'basic', label: 'Basic Salary', value: fmtMoneyExact(st.basicSalary) },
              { key: 'allow', label: 'Total Allowances', value: fmtMoneyExact(st.totalAllowances) },
              { key: 'ded', label: 'Fixed Deductions', value: fmtMoneyExact(st.totalDeductions) },
              { key: 'fund', label: 'Employee Funds', value: fmtMoneyExact(st.fundEmployee) },
              { key: 'gross', label: 'Estimated Gross', value: fmtMoneyExact(st.estimatedGross) },
            ]}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ fontSize: 15, fontWeight: 500 }}>Allowances</h3>
            <DataTable
              columns={renderCompCols('allowance')}
              data={st.allowances}
              rowKey={(r) => r.componentId}
              emptyTitle="No allowances"
              emptyDescription="Assign grade allowances in Payroll Setup."
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ fontSize: 15, fontWeight: 500 }}>Fixed Deductions</h3>
            <DataTable
              columns={renderCompCols('deduction')}
              data={st.deductions}
              rowKey={(r) => r.componentId}
              emptyTitle="No deductions"
              emptyDescription="Assign grade deductions in Payroll Setup."
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ fontSize: 15, fontWeight: 500 }}>Funds</h3>
            <DataTable
              columns={[
                {
                  key: 'name',
                  header: 'Fund',
                  render: (r) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <strong>{r.name}</strong>
                      {r.isOverridden && <Badge variant="info">Customized</Badge>}
                    </div>
                  ),
                },
                { key: 'empPct', header: 'Emp %', align: 'right', render: (r) => `${r.employeePercent}%` },
                { key: 'erPct', header: 'Employer %', align: 'right', render: (r) => `${r.employerPercent}%` },
                { key: 'madd', header: 'Month Add', align: 'right', hideBelow: 'md', render: (r) => fmtMoneyExact(r.monthAddition) },
                { key: 'empAmt', header: 'Emp Amt', align: 'right', render: (r) => fmtMoneyExact(r.employeeAmount) },
                { key: 'erAmt', header: 'Er Amt', align: 'right', hideBelow: 'md', render: (r) => fmtMoneyExact(r.employerAmount) },
                ...(canManageSetup
                  ? [
                      {
                        key: 'actions',
                        header: 'Override',
                        align: 'right' as const,
                        render: (r: ResolvedFundAmountDto) => (
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => setFundOverride(r)}
                              style={{ padding: '4px 9px', fontSize: 12 }}
                            >
                              Set
                            </button>
                            {r.isOverridden && (
                              <button
                                type="button"
                                className="ui-icon-btn"
                                title="Revert to Grade Default"
                                onClick={() => revertFundMut.mutate(r.fundId)}
                              >
                                <RotateCcw size={13} />
                              </button>
                            )}
                          </div>
                        ),
                      },
                    ]
                  : []),
              ]}
              data={st.funds}
              rowKey={(r) => r.fundId}
              emptyTitle="No funds"
              emptyDescription="No funds configured for this grade or employee."
            />
          </div>

          {/* What-If Simulator */}
          <div className="card" style={{ padding: 16, background: 'var(--color-linen)' }}>
            <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>What-If Net Pay Simulator</h3>
            <p style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)', marginBottom: 12 }}>
              Simulate payroll for {ym} using actual attendance, loans & statutory rules without writing to DB.
            </p>
            <FormGrid cols={2}>
              <Field label="Hypothetical Basic Salary (PKR)">
                <Input
                  type="number"
                  min={1}
                  value={basicSim}
                  onChange={(e) => setBasicSim(e.target.value)}
                />
              </Field>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={simMut.isPending}
                  onClick={() => simMut.mutate()}
                  style={{ padding: '10px 18px', fontSize: 14 }}
                >
                  <Play size={14} /> {simMut.isPending ? 'Simulating…' : 'Simulate Net Pay'}
                </button>
              </div>
            </FormGrid>

            {simResult && (
              <div style={{ marginTop: 14 }}>
                <StatCards
                  items={[
                    { key: 'sb', label: 'Simulated Basic', value: fmtMoneyExact(simResult.basicSalary) },
                    { key: 'sg', label: 'Simulated Gross', value: fmtMoneyExact(simResult.grossSalary) },
                    {
                      key: 'sd',
                      label: 'Total Deductions',
                      value: fmtMoneyExact(simResult.totalDeductionsAndContributions),
                    },
                    { key: 'sn', label: 'Simulated Net', value: fmtMoneyExact(simResult.netSalary) },
                  ]}
                />
              </div>
            )}
          </div>
        </>
      )}

      {compOverride && (
        <ComponentOverrideModal
          employeeId={employeeId}
          kind={compOverride.kind}
          item={compOverride.item}
          onClose={() => setCompOverride(null)}
        />
      )}

      {fundOverride && (
        <FundOverrideModal
          employeeId={employeeId}
          item={fundOverride}
          onClose={() => setFundOverride(null)}
        />
      )}
    </div>
  );
}

function ComponentOverrideModal({
  employeeId,
  kind,
  item,
  onClose,
}: {
  employeeId: number;
  kind: 'allowance' | 'deduction';
  item: ResolvedComponentDto;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [amount, setAmount] = useState(String(item.overrideAmount ?? item.gradeAmount ?? 0));

  const mut = useMutation({
    mutationFn: () =>
      kind === 'allowance'
        ? payrollApi.upsertAllowanceOverride(employeeId, {
            allowanceId: item.componentId,
            amount: Number(amount),
          })
        : payrollApi.upsertDeductionOverride(employeeId, {
            deductionId: item.componentId,
            amount: Number(amount),
          }),
    onSuccess: () => {
      toast.success('Override saved');
      qc.invalidateQueries({ queryKey: ['salary-structure', employeeId] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Override ${item.name}`}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Save Override'}
          </button>
        </>
      }
    >
      <Field label="Employee Custom Amount (PKR)" required>
        <Input
          type="number"
          min={0}
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </Field>
    </Modal>
  );
}

function FundOverrideModal({
  employeeId,
  item,
  onClose,
}: {
  employeeId: number;
  item: ResolvedFundAmountDto;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [empPct, setEmpPct] = useState(String(item.employeePercent));
  const [erPct, setErPct] = useState(String(item.employerPercent));

  const mut = useMutation({
    mutationFn: () =>
      payrollApi.upsertFundOverride(employeeId, {
        fundId: item.fundId,
        employeeSharePercent: Number(empPct),
        employerSharePercent: Number(erPct),
      }),
    onSuccess: () => {
      toast.success('Fund override saved');
      qc.invalidateQueries({ queryKey: ['salary-structure', employeeId] });
      onClose();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Override Fund · ${item.name}`}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} style={{ padding: '8px 16px' }}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={mut.isPending}
            onClick={() => mut.mutate()}
            style={{ padding: '8px 18px' }}
          >
            {mut.isPending ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <FormGrid cols={2}>
        <Field label="Employee Share %" required>
          <Input type="number" step="0.01" min={0} max={100} value={empPct} onChange={(e) => setEmpPct(e.target.value)} />
        </Field>
        <Field label="Employer Share %" required>
          <Input type="number" step="0.01" min={0} max={100} value={erPct} onChange={(e) => setErPct(e.target.value)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
