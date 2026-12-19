import api from '@/lib/api';
import { downloadFile } from '@/utils/download';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export type PayrollRunStatus = 'Provisional' | 'Final';

export interface PayrollComponentDto {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
}

export interface SavePayrollComponentDto {
  name: string;
  description?: string;
  isActive: boolean;
}

export interface OvertimeRuleDto {
  id: number;
  gradeId: number;
  gradeName: string;
  multiplier: number;
  minOTHours: number;
  maxOTHours: number;
}

export interface SaveOvertimeRuleDto {
  gradeId: number;
  multiplier: number;
  minOTHours: number;
  maxOTHours: number;
}

export interface GradeComponentDto {
  id: number;
  gradeId: number;
  gradeName: string;
  componentId: number;
  componentName: string;
  amount: number;
}

export interface SaveGradeComponentDto {
  gradeId: number;
  componentId: number;
  amount: number;
}

export interface GradeFundDto {
  id: number;
  gradeId: number;
  gradeName: string;
  fundId: number;
  fundName: string;
  employeeSharePercent: number;
  employerSharePercent: number;
}

export interface SaveGradeFundDto {
  gradeId: number;
  fundId: number;
  employeeSharePercent: number;
  employerSharePercent: number;
}

export interface ResolvedComponentDto {
  componentId: number;
  name: string;
  gradeAmount?: number | null;
  overrideAmount?: number | null;
  monthAmount?: number | null;
  finalAmount: number;
  isOverridden: boolean;
}

export interface ResolvedFundAmountDto {
  fundId: number;
  name: string;
  employeePercent: number;
  employerPercent: number;
  monthAddition: number;
  employeeAmount: number;
  employerAmount: number;
  isOverridden: boolean;
}

export interface SalaryStructureDto {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  gradeId: number;
  gradeName: string;
  basicSalary: number;
  year: number;
  month: number;
  allowances: ResolvedComponentDto[];
  deductions: ResolvedComponentDto[];
  funds: ResolvedFundAmountDto[];
  overtimeRule?: {
    multiplier: number;
    minOTHours: number;
    maxOTHours: number;
  } | null;
  totalAllowances: number;
  totalDeductions: number;
  fundEmployee: number;
  fundEmployer: number;
  estimatedGross: number;
}

export interface MonthAdditionDto {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  componentId: number;
  componentName: string;
  month: string;
  year: number;
  monthNumber: number;
  amount: number;
}

export interface MonthComponentQuery extends PagedParams {
  employeeId?: number;
  year?: number;
  month?: number;
}

export interface CreateMonthAdditionDto {
  employeeId: number;
  componentId: number;
  year: number;
  month: number;
  amount: number;
}

export interface PayrollRunDto {
  erpSyncStatus?: string | null;
  erpVoucherNumber?: string | null;
  erpDisbursementRef?: string | null;
  erpPaymentReference?: string | null;
  id: number;
  year: number;
  month: number;
  status: PayrollRunStatus;
  runDate: string;
  runByUserId: string;
  notes?: string | null;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  finalizedAt?: string | null;
  finalizedBy?: string | null;
}

export interface PayrollDetailRowDto {
  id: number;
  payrollRunId: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  basicSalary: number;
  totalAllowances: number;
  overtimeAmount: number;
  grossSalary: number;
  allDeductionsTotal: number;
  netSalary: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  overtimeHours: number;
}

export interface PayslipLineDto {
  name: string;
  amount: number;
  meta?: string | null;
}

export interface PayslipDto {
  detailId: number;
  payrollRunId: number;
  year: number;
  month: number;
  runStatus: PayrollRunStatus;
  companyName: string;
  companyAddress?: string | null;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  designationName: string;
  gradeName: string;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  iban?: string | null;
  presentDays: number;
  absentDays: number;
  effectiveAbsentDays: number;
  halfDays: number;
  lateDays: number;
  lateDeductionDays: number;
  unpaidLeaveDays: number;
  overtimeHours: number;
  payableOtHours: number;
  basicSalary: number;
  earningsLines: PayslipLineDto[];
  lessFromGrossLines: PayslipLineDto[];
  deductionLines: PayslipLineDto[];
  employerContributions: PayslipLineDto[];
  grossSalary: number;
  totalDeductionsAndContributions: number;
  netSalary: number;
  netClampedToZero: boolean;
}

export interface MyPayslipItemDto {
  detailId: number;
  payrollRunId: number;
  year: number;
  month: number;
  basicSalary: number;
  grossSalary: number;
  netSalary: number;
  presentDays: number;
  absentDays: number;
  finalizedAt?: string | null;
}

export const payrollApi = {
  // Components
  getAllowances: (params: PagedParams & { activeOnly?: boolean }) =>
    api.get<ApiResponse<PagedResult<PayrollComponentDto>>>('/allowances', { params }).then((r) => r.data),
  createAllowance: (dto: SavePayrollComponentDto) =>
    api.post<ApiResponse<PayrollComponentDto>>('/allowances', dto).then((r) => r.data),
  updateAllowance: (id: number, dto: SavePayrollComponentDto) =>
    api.put<ApiResponse<PayrollComponentDto>>(`/allowances/${id}`, dto).then((r) => r.data),
  deleteAllowance: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/allowances/${id}`).then((r) => r.data),

  getDeductions: (params: PagedParams & { activeOnly?: boolean }) =>
    api.get<ApiResponse<PagedResult<PayrollComponentDto>>>('/deductions', { params }).then((r) => r.data),
  createDeduction: (dto: SavePayrollComponentDto) =>
    api.post<ApiResponse<PayrollComponentDto>>('/deductions', dto).then((r) => r.data),
  updateDeduction: (id: number, dto: SavePayrollComponentDto) =>
    api.put<ApiResponse<PayrollComponentDto>>(`/deductions/${id}`, dto).then((r) => r.data),
  deleteDeduction: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/deductions/${id}`).then((r) => r.data),

  getFunds: (params: PagedParams & { activeOnly?: boolean }) =>
    api.get<ApiResponse<PagedResult<PayrollComponentDto>>>('/funds', { params }).then((r) => r.data),
  createFund: (dto: SavePayrollComponentDto) =>
    api.post<ApiResponse<PayrollComponentDto>>('/funds', dto).then((r) => r.data),
  updateFund: (id: number, dto: SavePayrollComponentDto) =>
    api.put<ApiResponse<PayrollComponentDto>>(`/funds/${id}`, dto).then((r) => r.data),
  deleteFund: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/funds/${id}`).then((r) => r.data),

  // Overtime Rules
  getOvertimeRules: (gradeId?: number) =>
    api.get<ApiResponse<OvertimeRuleDto[]>>('/overtime-rules', { params: { gradeId } }).then((r) => r.data),
  createOvertimeRule: (dto: SaveOvertimeRuleDto) =>
    api.post<ApiResponse<OvertimeRuleDto>>('/overtime-rules', dto).then((r) => r.data),
  updateOvertimeRule: (id: number, dto: SaveOvertimeRuleDto) =>
    api.put<ApiResponse<OvertimeRuleDto>>(`/overtime-rules/${id}`, dto).then((r) => r.data),
  deleteOvertimeRule: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/overtime-rules/${id}`).then((r) => r.data),

  // Grade Components
  getGradeAllowances: (gradeId?: number) =>
    api.get<ApiResponse<GradeComponentDto[]>>('/grade-allowances', { params: { gradeId } }).then((r) => r.data),
  createGradeAllowance: (dto: SaveGradeComponentDto) =>
    api.post<ApiResponse<GradeComponentDto>>('/grade-allowances', dto).then((r) => r.data),
  updateGradeAllowance: (id: number, dto: SaveGradeComponentDto) =>
    api.put<ApiResponse<GradeComponentDto>>(`/grade-allowances/${id}`, dto).then((r) => r.data),
  deleteGradeAllowance: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/grade-allowances/${id}`).then((r) => r.data),

  getGradeDeductions: (gradeId?: number) =>
    api.get<ApiResponse<GradeComponentDto[]>>('/grade-deductions', { params: { gradeId } }).then((r) => r.data),
  createGradeDeduction: (dto: SaveGradeComponentDto) =>
    api.post<ApiResponse<GradeComponentDto>>('/grade-deductions', dto).then((r) => r.data),
  updateGradeDeduction: (id: number, dto: SaveGradeComponentDto) =>
    api.put<ApiResponse<GradeComponentDto>>(`/grade-deductions/${id}`, dto).then((r) => r.data),
  deleteGradeDeduction: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/grade-deductions/${id}`).then((r) => r.data),

  getGradeFunds: (gradeId?: number) =>
    api.get<ApiResponse<GradeFundDto[]>>('/grade-funds', { params: { gradeId } }).then((r) => r.data),
  createGradeFund: (dto: SaveGradeFundDto) =>
    api.post<ApiResponse<GradeFundDto>>('/grade-funds', dto).then((r) => r.data),
  updateGradeFund: (id: number, dto: SaveGradeFundDto) =>
    api.put<ApiResponse<GradeFundDto>>(`/grade-funds/${id}`, dto).then((r) => r.data),
  deleteGradeFund: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/grade-funds/${id}`).then((r) => r.data),

  // Employee Overrides & Structure
  upsertAllowanceOverride: (employeeId: number, dto: { allowanceId: number; amount: number }) =>
    api.post<ApiResponse<unknown>>(`/employees/${employeeId}/allowance-overrides`, dto).then((r) => r.data),
  deleteAllowanceOverride: (employeeId: number, componentId: number) =>
    api.delete<ApiResponse<unknown>>(`/employees/${employeeId}/allowance-overrides/${componentId}`).then((r) => r.data),

  upsertDeductionOverride: (employeeId: number, dto: { deductionId: number; amount: number }) =>
    api.post<ApiResponse<unknown>>(`/employees/${employeeId}/deduction-overrides`, dto).then((r) => r.data),
  deleteDeductionOverride: (employeeId: number, componentId: number) =>
    api.delete<ApiResponse<unknown>>(`/employees/${employeeId}/deduction-overrides/${componentId}`).then((r) => r.data),

  upsertFundOverride: (
    employeeId: number,
    dto: { fundId: number; employeeSharePercent: number; employerSharePercent: number }
  ) =>
    api.post<ApiResponse<unknown>>(`/employees/${employeeId}/fund-overrides`, dto).then((r) => r.data),
  deleteFundOverride: (employeeId: number, componentId: number) =>
    api.delete<ApiResponse<unknown>>(`/employees/${employeeId}/fund-overrides/${componentId}`).then((r) => r.data),

  getSalaryStructure: (employeeId: number, year: number, month: number) =>
    api
      .get<ApiResponse<SalaryStructureDto>>(`/employees/${employeeId}/salary-structure`, {
        params: { year, month },
      })
      .then((r) => r.data),

  // Month Additions
  getMonthAllowances: (params: MonthComponentQuery) =>
    api.get<ApiResponse<PagedResult<MonthAdditionDto>>>('/month-allowances', { params }).then((r) => r.data),
  createMonthAllowance: (dto: CreateMonthAdditionDto) =>
    api.post<ApiResponse<MonthAdditionDto>>('/month-allowances', dto).then((r) => r.data),
  deleteMonthAllowance: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/month-allowances/${id}`).then((r) => r.data),

  getMonthDeductions: (params: MonthComponentQuery) =>
    api.get<ApiResponse<PagedResult<MonthAdditionDto>>>('/month-deductions', { params }).then((r) => r.data),
  createMonthDeduction: (dto: CreateMonthAdditionDto) =>
    api.post<ApiResponse<MonthAdditionDto>>('/month-deductions', dto).then((r) => r.data),
  deleteMonthDeduction: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/month-deductions/${id}`).then((r) => r.data),

  getMonthFunds: (params: MonthComponentQuery) =>
    api.get<ApiResponse<PagedResult<MonthAdditionDto>>>('/month-funds', { params }).then((r) => r.data),
  createMonthFund: (dto: CreateMonthAdditionDto) =>
    api.post<ApiResponse<MonthAdditionDto>>('/month-funds', dto).then((r) => r.data),
  deleteMonthFund: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/month-funds/${id}`).then((r) => r.data),

  // Payroll Runs & Simulation
  getRuns: (params: PagedParams & { year?: number; status?: PayrollRunStatus | '' }) =>
    api
      .get<ApiResponse<PagedResult<PayrollRunDto>>>('/payroll-runs', {
        params: { ...params, status: params.status || undefined },
      })
      .then((r) => r.data),

  getRunById: (id: number) =>
    api.get<ApiResponse<PayrollRunDto>>(`/payroll-runs/${id}`).then((r) => r.data),

  getRunDetails: (runId: number, params: PagedParams & { departmentId?: number }) =>
    api
      .get<ApiResponse<PagedResult<PayrollDetailRowDto>>>(`/payroll-runs/${runId}/details`, { params })
      .then((r) => r.data),

  createRun: (dto: { year: number; month: number; notes?: string }) =>
    api.post<ApiResponse<PayrollRunDto>>('/payroll-runs', dto).then((r) => r.data),

  finalizeRun: (id: number) =>
    api.post<ApiResponse<PayrollRunDto>>(`/payroll-runs/${id}/finalize`).then((r) => r.data),

  deleteRun: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/payroll-runs/${id}`).then((r) => r.data),

  simulate: (dto: { employeeId: number; year: number; month: number; basicSalaryOverride?: number | null }) =>
    api.post<ApiResponse<PayslipDto>>('/payroll/simulate', dto).then((r) => r.data),

  // Payslips
  getPayslip: (detailId: number) =>
    api.get<ApiResponse<PayslipDto>>(`/payslips/${detailId}`).then((r) => r.data),

  getMyPayslips: (year?: number) =>
    api.get<ApiResponse<MyPayslipItemDto[]>>('/payslips/my', { params: { year } }).then((r) => r.data),

  downloadPayslipPdf: (detailId: number, fallbackName = `payslip-${detailId}.pdf`) =>
    downloadFile(`/payslips/${detailId}/pdf`, undefined, fallbackName),

  downloadRunZip: (runId: number, fallbackName = `payslips-${runId}.zip`) =>
    downloadFile(`/payroll-runs/${runId}/payslips/zip`, undefined, fallbackName),
};
