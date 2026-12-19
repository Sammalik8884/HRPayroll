import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Save } from 'lucide-react';
import {
  PageHeader, Field, Input, Select, Textarea, FormGrid, RequirePerm, Spinner, ErrorState, Skeleton,
} from '@/components/ui';
import { EmployeePicker } from '@/components/ui/EmployeePicker';
import { useLookups } from '@/hooks/useLookups';
import { employeeApi, type CreateEmployeeDto, type UpdateEmployeeDto } from '@/services/employeeApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDateInput } from '@/utils/format';

const baseSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  fatherName: z.string().min(1, 'Father name is required').max(100),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other']),
  cnic: z.string().regex(/^\d{5}-?\d{7}-?\d$/, 'CNIC must be 13 digits (e.g. 35202-1234567-1)'),
  cnicExpiry: z.string().optional(),
  bloodGroup: z.string().optional(),
  maritalStatus: z.string().optional(),
  personalEmail: z.string().email('Invalid email').or(z.literal('')).optional(),
  personalPhone: z.string().max(20).optional(),
  permanentAddress: z.string().optional(),
  currentAddress: z.string().optional(),
  emergencyContactName: z.string().max(100).optional(),
  emergencyContactPhone: z.string().max(20).optional(),
  joiningDate: z.string().min(1, 'Joining date is required'),
  confirmationDate: z.string().optional(),
  resignationDate: z.string().optional(),
  terminationDate: z.string().optional(),
  isActive: z.boolean().optional(),
  departmentId: z.coerce.number().min(1, 'Department is required'),
  designationId: z.coerce.number().min(1, 'Designation is required'),
  gradeId: z.coerce.number().min(1, 'Grade is required'),
  shiftId: z.string().optional(),
  sectionId: z.string().optional(),
  employeeStatusId: z.coerce.number().min(1, 'Status is required'),
  reportingManagerId: z.number().nullable().optional(),
  basicSalary: z.coerce.number().min(0).optional(),
  bankName: z.string().optional(),
  bankAccountNumber: z.string().optional(),
  iban: z.string().max(34).optional(),
  bankBranchCode: z.string().optional(),
  taxNumber: z.string().optional(),
});

type FormValues = z.infer<typeof baseSchema>;

export default function EmployeeFormPage() {
  return (
    <RequirePerm perm="Employees.Manage">
      <EmployeeFormContent />
    </RequirePerm>
  );
}

function EmployeeFormContent() {
  const { id } = useParams();
  const isEdit = !!id;
  const employeeId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const lookups = useLookups();

  const detailQ = useQuery({
    queryKey: ['employee', employeeId],
    queryFn: () => employeeApi.getById(employeeId).then((r) => r.data!),
    enabled: isEdit && Number.isFinite(employeeId),
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<FormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(baseSchema) as any,
    defaultValues: {
      gender: 'Male',
      isActive: true,
      basicSalary: 50000,
      joiningDate: fmtDateInput(new Date()),
      reportingManagerId: null,
    },
  });

  useEffect(() => {
    const emp = detailQ.data;
    if (emp) {
      reset({
        firstName: emp.firstName,
        lastName: emp.lastName,
        fatherName: emp.fatherName,
        dateOfBirth: fmtDateInput(emp.dateOfBirth),
        gender: emp.gender,
        cnic: emp.cnic,
        cnicExpiry: fmtDateInput(emp.cnicExpiry),
        bloodGroup: emp.bloodGroup ?? '',
        maritalStatus: emp.maritalStatus ?? '',
        personalEmail: emp.personalEmail ?? '',
        personalPhone: emp.personalPhone ?? '',
        permanentAddress: emp.permanentAddress ?? '',
        currentAddress: emp.currentAddress ?? '',
        emergencyContactName: emp.emergencyContactName ?? '',
        emergencyContactPhone: emp.emergencyContactPhone ?? '',
        joiningDate: fmtDateInput(emp.joiningDate),
        confirmationDate: fmtDateInput(emp.confirmationDate),
        resignationDate: fmtDateInput(emp.resignationDate),
        terminationDate: fmtDateInput(emp.terminationDate),
        isActive: emp.isActive,
        departmentId: emp.departmentId,
        designationId: emp.designationId,
        gradeId: emp.gradeId,
        shiftId: emp.shiftId ? String(emp.shiftId) : '',
        sectionId: emp.sectionId ? String(emp.sectionId) : '',
        employeeStatusId: emp.employeeStatusId,
        reportingManagerId: emp.reportingManagerId ?? null,
        basicSalary: emp.basicSalary,
        bankName: emp.bankName ?? '',
        bankAccountNumber: emp.bankAccountNumber ?? '',
        iban: emp.iban ?? '',
        bankBranchCode: emp.bankBranchCode ?? '',
        taxNumber: emp.taxNumber ?? '',
      });
    }
  }, [detailQ.data, reset]);

  const selectedDeptId = Number(watch('departmentId') || 0);
  const filteredSections = lookups.sections.filter((s) => s.departmentId === selectedDeptId);

  const mut = useMutation({
    mutationFn: (v: FormValues) => {
      const common = {
        firstName: v.firstName,
        lastName: v.lastName,
        fatherName: v.fatherName,
        dateOfBirth: v.dateOfBirth,
        gender: v.gender,
        cnic: v.cnic,
        cnicExpiry: v.cnicExpiry || null,
        bloodGroup: v.bloodGroup || null,
        maritalStatus: v.maritalStatus || null,
        personalEmail: v.personalEmail || null,
        personalPhone: v.personalPhone || null,
        permanentAddress: v.permanentAddress || null,
        currentAddress: v.currentAddress || null,
        emergencyContactName: v.emergencyContactName || null,
        emergencyContactPhone: v.emergencyContactPhone || null,
        joiningDate: v.joiningDate,
        confirmationDate: v.confirmationDate || null,
        departmentId: Number(v.departmentId),
        designationId: Number(v.designationId),
        gradeId: Number(v.gradeId),
        shiftId: v.shiftId ? Number(v.shiftId) : null,
        sectionId: v.sectionId ? Number(v.sectionId) : null,
        employeeStatusId: Number(v.employeeStatusId),
        reportingManagerId: v.reportingManagerId ?? null,
        bankName: v.bankName || null,
        bankAccountNumber: v.bankAccountNumber || null,
        iban: v.iban || null,
        bankBranchCode: v.bankBranchCode || null,
        taxNumber: v.taxNumber || null,
      };

      if (isEdit) {
        const dto: UpdateEmployeeDto = {
          ...common,
          isActive: v.isActive ?? true,
          resignationDate: v.resignationDate || null,
          terminationDate: v.terminationDate || null,
        };
        return employeeApi.update(employeeId, dto);
      }

      if (!v.basicSalary || Number(v.basicSalary) <= 0) {
        throw new Error('Basic salary must be greater than 0.');
      }

      const dto: CreateEmployeeDto = {
        ...common,
        basicSalary: Number(v.basicSalary),
      };
      return employeeApi.create(dto);
    },
    onSuccess: (res) => {
      toast.success(isEdit ? 'Employee updated' : 'Employee created');
      qc.invalidateQueries({ queryKey: ['employees'] });
      if (isEdit) qc.invalidateQueries({ queryKey: ['employee', employeeId] });
      navigate(`/employees/${res.data!.id}`);
    },
    onError: (err) => toast.error(apiError(err)),
  });

  if (isEdit && detailQ.isLoading) {
    return (
      <div className="ui-page">
        <Skeleton height={48} />
        <Skeleton height={280} />
      </div>
    );
  }

  if (isEdit && detailQ.isError) {
    return <ErrorState message={apiError(detailQ.error)} onRetry={() => detailQ.refetch()} />;
  }

  return (
    <div className="ui-page">
      <PageHeader
        title={isEdit ? `Edit ${detailQ.data?.fullName ?? 'Employee'}` : 'Add New Employee'}
        subtitle={isEdit ? `Code: ${detailQ.data?.employeeCode}` : 'Complete all required sections to onboard an employee'}
        actions={
          <button type="button" className="btn-ghost" onClick={() => navigate(-1)} style={{ padding: '9px 16px', fontSize: 14 }}>
            <ArrowLeft size={15} /> Back
          </button>
        }
      />

      <form onSubmit={handleSubmit((vals) => mut.mutate(vals))} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* 1. Personal Details */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>1. Personal Information</h2>
          <FormGrid cols={3}>
            <Field label="First Name" required error={errors.firstName?.message}>
              <Input {...register('firstName')} hasError={!!errors.firstName} />
            </Field>
            <Field label="Last Name" required error={errors.lastName?.message}>
              <Input {...register('lastName')} hasError={!!errors.lastName} />
            </Field>
            <Field label="Father Name" required error={errors.fatherName?.message}>
              <Input {...register('fatherName')} hasError={!!errors.fatherName} />
            </Field>
            <Field label="Date of Birth" required error={errors.dateOfBirth?.message}>
              <Input type="date" {...register('dateOfBirth')} hasError={!!errors.dateOfBirth} />
            </Field>
            <Field label="Gender" required error={errors.gender?.message}>
              <Select {...register('gender')}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
            <Field label="CNIC" required error={errors.cnic?.message} hint="13 digits (dashes optional)">
              <Input {...register('cnic')} placeholder="35202-1234567-1" hasError={!!errors.cnic} />
            </Field>
            <Field label="CNIC Expiry">
              <Input type="date" {...register('cnicExpiry')} />
            </Field>
            <Field label="Blood Group">
              <Select {...register('bloodGroup')}>
                <option value="">—</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => <option key={b} value={b}>{b}</option>)}
              </Select>
            </Field>
            <Field label="Marital Status">
              <Select {...register('maritalStatus')}>
                <option value="">—</option>
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
          </FormGrid>
        </div>

        {/* 2. Contact & Emergency */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>2. Contact & Emergency</h2>
          <FormGrid cols={3}>
            <Field label="Personal Email" error={errors.personalEmail?.message}>
              <Input type="email" {...register('personalEmail')} hasError={!!errors.personalEmail} />
            </Field>
            <Field label="Personal Phone" error={errors.personalPhone?.message}>
              <Input {...register('personalPhone')} />
            </Field>
            <Field label="Emergency Contact Name">
              <Input {...register('emergencyContactName')} />
            </Field>
            <Field label="Emergency Contact Phone">
              <Input {...register('emergencyContactPhone')} />
            </Field>
            <Field label="Current Address">
              <Textarea {...register('currentAddress')} />
            </Field>
            <Field label="Permanent Address">
              <Textarea {...register('permanentAddress')} />
            </Field>
          </FormGrid>
        </div>

        {/* 3. Organization & Employment */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>3. Employment & Organization</h2>
          <FormGrid cols={3}>
            <Field label="Department" required error={errors.departmentId?.message}>
              <Select
                {...register('departmentId', {
                  onChange: () => setValue('sectionId', ''),
                })}
                hasError={!!errors.departmentId}
              >
                <option value="">Select department…</option>
                {lookups.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
            <Field label="Section">
              <Select {...register('sectionId')}>
                <option value="">None</option>
                {filteredSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <Field label="Designation" required error={errors.designationId?.message}>
              <Select {...register('designationId')} hasError={!!errors.designationId}>
                <option value="">Select designation…</option>
                {lookups.designations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
            <Field label="Grade" required error={errors.gradeId?.message}>
              <Select {...register('gradeId')} hasError={!!errors.gradeId}>
                <option value="">Select grade…</option>
                {lookups.grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </Field>
            <Field label="Employee Status" required error={errors.employeeStatusId?.message}>
              <Select {...register('employeeStatusId')} hasError={!!errors.employeeStatusId}>
                <option value="">Select status…</option>
                {lookups.statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <Field label="Default Shift">
              <Select {...register('shiftId')}>
                <option value="">Use company default</option>
                {lookups.shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <Field label="Joining Date" required error={errors.joiningDate?.message}>
              <Input type="date" {...register('joiningDate')} hasError={!!errors.joiningDate} />
            </Field>
            <Field label="Confirmation Date">
              <Input type="date" {...register('confirmationDate')} />
            </Field>
            <Field label="Reporting Manager">
              <Controller
                name="reportingManagerId"
                control={control}
                render={({ field }) => (
                  <EmployeePicker
                    value={field.value}
                    onChange={field.onChange}
                    excludeId={isEdit ? employeeId : undefined}
                    placeholder="No reporting manager"
                  />
                )}
              />
            </Field>
            {isEdit && (
              <>
                <Field label="Resignation Date">
                  <Input type="date" {...register('resignationDate')} />
                </Field>
                <Field label="Termination Date">
                  <Input type="date" {...register('terminationDate')} />
                </Field>
                <div style={{ display: 'flex', alignItems: 'center', paddingTop: 22 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                    <input type="checkbox" {...register('isActive')} />
                    Active Employee
                  </label>
                </div>
              </>
            )}
          </FormGrid>
        </div>

        {/* 4. Salary & Bank */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>4. Salary & Banking</h2>
          <FormGrid cols={3}>
            {!isEdit && (
              <Field label="Initial Basic Salary (PKR)" required error={errors.basicSalary?.message} hint="Changes later via Salary Increments">
                <Input type="number" step="0.01" min="1" {...register('basicSalary')} hasError={!!errors.basicSalary} />
              </Field>
            )}
            <Field label="Bank Name"><Input {...register('bankName')} /></Field>
            <Field label="Account Number"><Input {...register('bankAccountNumber')} /></Field>
            <Field label="IBAN" error={errors.iban?.message}><Input {...register('iban')} hasError={!!errors.iban} /></Field>
            <Field label="Branch Code"><Input {...register('bankBranchCode')} /></Field>
            <Field label="Tax / NTN Number"><Input {...register('taxNumber')} /></Field>
          </FormGrid>
        </div>

        {/* Sticky action bar */}
        <div className="ui-sticky-bar">
          <button type="button" className="btn-ghost" onClick={() => navigate('/employees')} style={{ padding: '10px 18px', fontSize: 14 }}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={mut.isPending} style={{ padding: '10px 22px', fontSize: 14 }}>
            {mut.isPending ? <Spinner size={15} /> : <Save size={15} />}
            {isEdit ? 'Save Changes' : 'Create Employee'}
          </button>
        </div>
      </form>
    </div>
  );
}
