import api from '@/lib/api';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export type LoanStatus = 'Active' | 'Closed' | 'EarlyClosed';
export type AdvanceStatus = 'Pending' | 'Approved' | 'Rejected' | 'Recovered';

export interface LoanQuery extends PagedParams {
  employeeId?: number;
  departmentId?: number;
  status?: LoanStatus | '';
}

export interface LoanInstallmentDto {
  id: number;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  isPaid: boolean;
  isWaived: boolean;
  paidDate?: string | null;
}

export interface LoanListDto {
  erpSyncStatus?: string | null;
  erpVoucherNumber?: string | null;
  erpDisbursementRef?: string | null;
  erpPaymentReference?: string | null;
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  loanAmount: number;
  remainingBalance: number;
  totalInstallments: number;
  remainingInstallments: number;
  installmentAmount: number;
  issueDate: string;
  endDate: string;
  status: LoanStatus;
  notes?: string | null;
}

export interface LoanDetailDto extends LoanListDto {
  installments: LoanInstallmentDto[];
}

export interface CreateLoanDto {
  employeeId: number;
  loanAmount: number;
  totalInstallments: number;
  issueDate: string;
  firstDueDate: string;
  notes?: string;
}

export interface AdvanceQuery extends PagedParams {
  employeeId?: number;
  departmentId?: number;
  status?: AdvanceStatus | '';
  year?: number;
  month?: number;
}

export interface AdvanceDto {
  erpSyncStatus?: string | null;
  erpVoucherNumber?: string | null;
  erpDisbursementRef?: string | null;
  erpPaymentReference?: string | null;
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  amount: number;
  requestDate: string;
  status: AdvanceStatus;
  recoveryMonth: string;
  approvedById: number;
  approvedByName?: string | null;
  isRecovered: boolean;
  reason?: string | null;
  rejectionReason?: string | null;
}

export interface RequestAdvanceDto {
  employeeId?: number | null;
  amount: number;
  recoveryMonth: string;
  reason?: string;
}

export interface AdvanceRuleDto {
  id: number;
  minServiceMonths: number;
  maxAdvancesPerYear: number;
  isActive: boolean;
}

export interface SaveAdvanceRuleDto {
  minServiceMonths: number;
  maxAdvancesPerYear: number;
  isActive: boolean;
}

export interface GradeAdvanceDto {
  id: number;
  gradeId: number;
  gradeName: string;
  maxAmount: number;
  maxPercentOfBasic: number;
}

export interface SaveGradeAdvanceDto {
  gradeId: number;
  maxAmount: number;
  maxPercentOfBasic: number;
}

export const loanAdvanceApi = {
  // Loans
  getLoans: (params: LoanQuery) =>
    api
      .get<ApiResponse<PagedResult<LoanListDto>>>('/loans', {
        params: { ...params, status: params.status || undefined },
      })
      .then((r) => r.data),

  getLoanById: (id: number) =>
    api.get<ApiResponse<LoanDetailDto>>(`/loans/${id}`).then((r) => r.data),

  getEmployeeLoans: (employeeId: number) =>
    api.get<ApiResponse<LoanListDto[]>>(`/employees/${employeeId}/loans`).then((r) => r.data),

  getMyLoans: () =>
    api.get<ApiResponse<LoanListDto[]>>('/loans/my').then((r) => r.data),

  createLoan: (dto: CreateLoanDto) =>
    api.post<ApiResponse<LoanDetailDto>>('/loans', dto).then((r) => r.data),

  payNextInstallment: (id: number) =>
    api.post<ApiResponse<LoanDetailDto>>(`/loans/${id}/pay-installment`).then((r) => r.data),

  earlyCloseLoan: (id: number, notes?: string) =>
    api.post<ApiResponse<LoanDetailDto>>(`/loans/${id}/early-close`, { notes }).then((r) => r.data),

  // Advances
  getAdvances: (params: AdvanceQuery) =>
    api
      .get<ApiResponse<PagedResult<AdvanceDto>>>('/advances', {
        params: { ...params, status: params.status || undefined },
      })
      .then((r) => r.data),

  getMyAdvances: (params: AdvanceQuery) =>
    api
      .get<ApiResponse<PagedResult<AdvanceDto>>>('/advances/my', {
        params: { ...params, status: params.status || undefined },
      })
      .then((r) => r.data),

  getPendingAdvanceApprovals: (params: AdvanceQuery) =>
    api
      .get<ApiResponse<PagedResult<AdvanceDto>>>('/advances/pending-approvals', {
        params: { ...params, status: undefined },
      })
      .then((r) => r.data),

  getEmployeeAdvances: (employeeId: number) =>
    api.get<ApiResponse<AdvanceDto[]>>(`/employees/${employeeId}/advances`).then((r) => r.data),

  requestAdvance: (dto: RequestAdvanceDto) =>
    api.post<ApiResponse<AdvanceDto>>('/advances', dto).then((r) => r.data),

  approveAdvance: (id: number) =>
    api.post<ApiResponse<AdvanceDto>>(`/advances/${id}/approve`).then((r) => r.data),

  rejectAdvance: (id: number, rejectionReason: string) =>
    api
      .post<ApiResponse<AdvanceDto>>(`/advances/${id}/reject`, { rejectionReason })
      .then((r) => r.data),

  // Advance Rules
  getAdvanceRules: () =>
    api.get<ApiResponse<AdvanceRuleDto[]>>('/advance-rules').then((r) => r.data),

  createAdvanceRule: (dto: SaveAdvanceRuleDto) =>
    api.post<ApiResponse<AdvanceRuleDto>>('/advance-rules', dto).then((r) => r.data),

  updateAdvanceRule: (id: number, dto: SaveAdvanceRuleDto) =>
    api.put<ApiResponse<AdvanceRuleDto>>(`/advance-rules/${id}`, dto).then((r) => r.data),

  deleteAdvanceRule: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/advance-rules/${id}`).then((r) => r.data),

  // Grade Advances
  getGradeAdvances: (gradeId?: number) =>
    api
      .get<ApiResponse<GradeAdvanceDto[]>>('/grade-advances', { params: { gradeId } })
      .then((r) => r.data),

  createGradeAdvance: (dto: SaveGradeAdvanceDto) =>
    api.post<ApiResponse<GradeAdvanceDto>>('/grade-advances', dto).then((r) => r.data),

  updateGradeAdvance: (id: number, dto: SaveGradeAdvanceDto) =>
    api.put<ApiResponse<GradeAdvanceDto>>(`/grade-advances/${id}`, dto).then((r) => r.data),

  deleteGradeAdvance: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/grade-advances/${id}`).then((r) => r.data),
};
