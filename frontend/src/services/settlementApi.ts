import api from '@/lib/api';
import { downloadFile } from '@/utils/download';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export type SeparationType =
  | 'Resignation'
  | 'Termination'
  | 'Retirement'
  | 'ContractEnd'
  | 'Death';

export interface CalculateSettlementDto {
  employeeId: number;
  lastWorkingDate: string;
  separationType: SeparationType;
  otherDeductions: number;
  notes?: string;
}

export interface SettlementPreviewDto {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  gradeName: string;
  joiningDate: string;
  lastWorkingDate: string;
  separationType: SeparationType;
  basicSalary: number;
  yearsOfService: number;
  paidLeaveBalanceDays: number;
  pendingSalaryDays: number;
  gratuityAmount: number;
  leaveEncashmentAmount: number;
  pendingSalary: number;
  outstandingLoan: number;
  advanceRecovery: number;
  otherDeductions: number;
  netSettlement: number;
  notes?: string | null;
}

export interface SettlementDto {
  erpSyncStatus?: string | null;
  erpVoucherNumber?: string | null;
  erpDisbursementRef?: string | null;
  erpPaymentReference?: string | null;
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  settlementDate: string;
  lastWorkingDate: string;
  separationType: string;
  yearsOfService: number;
  gratuityAmount: number;
  leaveEncashmentAmount: number;
  pendingSalary: number;
  outstandingLoan: number;
  advanceRecovery: number;
  otherDeductions: number;
  netSettlement: number;
  isFinal: boolean;
  notes?: string | null;
}

export const settlementApi = {
  getPaged: (params: PagedParams & { isFinal?: boolean }) =>
    api.get<ApiResponse<PagedResult<SettlementDto>>>('/settlements', { params }).then((r) => r.data),

  getById: (id: number) =>
    api.get<ApiResponse<SettlementDto>>(`/settlements/${id}`).then((r) => r.data),

  calculatePreview: (dto: CalculateSettlementDto) =>
    api.post<ApiResponse<SettlementPreviewDto>>('/settlements/calculate', dto).then((r) => r.data),

  createDraft: (dto: CalculateSettlementDto) =>
    api.post<ApiResponse<SettlementDto>>('/settlements', dto).then((r) => r.data),

  finalize: (id: number) =>
    api.post<ApiResponse<SettlementDto>>(`/settlements/${id}/finalize`).then((r) => r.data),

  removeDraft: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/settlements/${id}`).then((r) => r.data),

  downloadPdf: (id: number, fallbackName = `settlement-${id}.pdf`) =>
    downloadFile(`/settlements/${id}/pdf`, undefined, fallbackName),
};
