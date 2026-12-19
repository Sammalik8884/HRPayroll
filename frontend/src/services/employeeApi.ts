import api from '@/lib/api';
import { downloadFile } from '@/utils/download';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export type Gender = 'Male' | 'Female' | 'Other';

export interface EmployeeQuery extends PagedParams {
  departmentId?: number;
  designationId?: number;
  gradeId?: number;
  employeeStatusId?: number;
  shiftId?: number;
  isActive?: boolean;
}

export interface EmployeeListDto {
  id: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  cnic: string;
  departmentId: number;
  departmentName: string;
  designationId: number;
  designationName: string;
  gradeId: number;
  gradeName: string;
  employeeStatusId: number;
  employeeStatusName: string;
  joiningDate: string;
  basicSalary: number;
  isActive: boolean;
  hasPhoto: boolean;
  reportingManagerId?: number | null;
  reportingManagerName?: string | null;
}

export interface EmployeeDetailsDto {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  fatherName: string;
  dateOfBirth: string;
  gender: Gender;
  cnic: string;
  cnicExpiry?: string | null;
  bloodGroup?: string | null;
  maritalStatus?: string | null;
  personalEmail?: string | null;
  personalPhone?: string | null;
  permanentAddress?: string | null;
  currentAddress?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  employeeCode: string;
  joiningDate: string;
  confirmationDate?: string | null;
  resignationDate?: string | null;
  terminationDate?: string | null;
  isActive: boolean;
  serviceYears: number;
  departmentId: number;
  departmentName: string;
  designationId: number;
  designationName: string;
  gradeId: number;
  gradeName: string;
  shiftId?: number | null;
  shiftName?: string | null;
  sectionId?: number | null;
  sectionName?: string | null;
  employeeStatusId: number;
  employeeStatusName: string;
  reportingManagerId?: number | null;
  reportingManagerName?: string | null;
  basicSalary: number;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  iban?: string | null;
  bankBranchCode?: string | null;
  taxNumber?: string | null;
  hasPhoto: boolean;
  userId?: number | null;
}

export interface EmployeeLookupDto {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentName: string;
}

export interface CreateEmployeeDto {
  firstName: string;
  lastName: string;
  fatherName: string;
  dateOfBirth: string;
  gender: Gender;
  cnic: string;
  cnicExpiry?: string | null;
  bloodGroup?: string | null;
  maritalStatus?: string | null;
  personalEmail?: string | null;
  personalPhone?: string | null;
  permanentAddress?: string | null;
  currentAddress?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  joiningDate: string;
  confirmationDate?: string | null;
  departmentId: number;
  designationId: number;
  gradeId: number;
  shiftId?: number | null;
  sectionId?: number | null;
  employeeStatusId: number;
  reportingManagerId?: number | null;
  basicSalary: number;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  iban?: string | null;
  bankBranchCode?: string | null;
  taxNumber?: string | null;
}

export type UpdateEmployeeDto = Omit<CreateEmployeeDto, 'basicSalary'> & {
  isActive: boolean;
  resignationDate?: string | null;
  terminationDate?: string | null;
};

export interface EmployeeDocumentDto {
  id: number;
  employeeId: number;
  documentType: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  expiryDate?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface SalaryIncrementDto {
  id: number;
  employeeId: number;
  employeeName: string;
  oldBasicSalary: number;
  newBasicSalary: number;
  effectiveDate: string;
  reason?: string | null;
  createdAt: string;
  createdBy: string;
}

export interface CurrentSalaryDto {
  employeeId: number;
  employeeName: string;
  currentBasicSalary: number;
  effectiveDate?: string | null;
}

export interface EmployeeReferenceDto {
  id: number;
  employeeId: number;
  name: string;
  relationship: string;
  organization?: string | null;
  designation?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
}

export type SaveEmployeeReferenceDto = Omit<EmployeeReferenceDto, 'id' | 'employeeId'>;

export const employeeApi = {
  getPaged: (params: EmployeeQuery) =>
    api.get<ApiResponse<PagedResult<EmployeeListDto>>>('/employees', { params }).then((r) => r.data),

  getById: (id: number) =>
    api.get<ApiResponse<EmployeeDetailsDto>>(`/employees/${id}`).then((r) => r.data),

  getMe: () =>
    api.get<ApiResponse<EmployeeDetailsDto | null>>('/employees/me').then((r) => r.data),

  lookup: (search?: string) =>
    api.get<ApiResponse<EmployeeLookupDto[]>>('/employees/lookup', { params: { search: search || undefined } }).then((r) => r.data),

  create: (dto: CreateEmployeeDto) =>
    api.post<ApiResponse<EmployeeDetailsDto>>('/employees', dto).then((r) => r.data),

  update: (id: number, dto: UpdateEmployeeDto) =>
    api.put<ApiResponse<EmployeeDetailsDto>>(`/employees/${id}`, dto).then((r) => r.data),

  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/employees/${id}`).then((r) => r.data),

  uploadPhoto: (id: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post<ApiResponse<null>>(`/employees/${id}/photo`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },

  createLogin: (id: number, dto: { email: string; password: string }) =>
    api.post<ApiResponse<{ userId: number }>>(`/employees/${id}/create-login`, dto).then((r) => r.data),

  // Documents
  getDocuments: (employeeId: number) =>
    api.get<ApiResponse<EmployeeDocumentDto[]>>(`/employees/${employeeId}/documents`).then((r) => r.data),

  uploadDocument: (
    employeeId: number,
    data: { file: File; documentType: string; expiryDate?: string; notes?: string }
  ) => {
    const fd = new FormData();
    fd.append('file', data.file);
    fd.append('documentType', data.documentType);
    if (data.expiryDate) fd.append('expiryDate', data.expiryDate);
    if (data.notes) fd.append('notes', data.notes);
    return api.post<ApiResponse<EmployeeDocumentDto>>(`/employees/${employeeId}/documents`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },

  deleteDocument: (employeeId: number, docId: number) =>
    api.delete<ApiResponse<null>>(`/employees/${employeeId}/documents/${docId}`).then((r) => r.data),

  // Salary
  getSalaryHistory: (employeeId: number) =>
    api.get<ApiResponse<SalaryIncrementDto[]>>(`/employees/${employeeId}/salary/history`).then((r) => r.data),

  getCurrentSalary: (employeeId: number) =>
    api.get<ApiResponse<CurrentSalaryDto>>(`/employees/${employeeId}/salary/current`).then((r) => r.data),

  createIncrement: (employeeId: number, dto: { newBasicSalary: number; effectiveDate: string; reason?: string }) =>
    api.post<ApiResponse<SalaryIncrementDto>>(`/employees/${employeeId}/salary/increment`, dto).then((r) => r.data),

  // References
  getReferences: (employeeId: number) =>
    api.get<ApiResponse<EmployeeReferenceDto[]>>(`/employees/${employeeId}/references`).then((r) => r.data),

  createReference: (employeeId: number, dto: SaveEmployeeReferenceDto) =>
    api.post<ApiResponse<EmployeeReferenceDto>>(`/employees/${employeeId}/references`, dto).then((r) => r.data),

  updateReference: (employeeId: number, refId: number, dto: SaveEmployeeReferenceDto) =>
    api.put<ApiResponse<EmployeeReferenceDto>>(`/employees/${employeeId}/references/${refId}`, dto).then((r) => r.data),

  deleteReference: (employeeId: number, refId: number) =>
    api.delete<ApiResponse<null>>(`/employees/${employeeId}/references/${refId}`).then((r) => r.data),

  exportExcel: (params: EmployeeQuery) =>
    downloadFile('/employees/export', params as Record<string, unknown>, 'employees.xlsx'),

  downloadImportTemplate: () =>
    downloadFile('/employees/import/template', undefined, 'employee-import-template.xlsx'),

  importExcel: (file: File, dryRun: boolean) => {
    const fd = new FormData();
    fd.append('file', file);
    return api
      .post<
        ApiResponse<{
          totalRows: number;
          validRows: number;
          createdCount: number;
          errors: Array<{ rowNumber: number; field: string; message: string }>;
        }>
      >('/employees/import', fd, {
        params: { dryRun },
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};
