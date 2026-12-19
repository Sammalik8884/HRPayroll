import api from '@/lib/api';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface GradeLeaveDto {
  id: number;
  gradeId: number;
  gradeName: string;
  leaveTypeId: number;
  leaveTypeName: string;
  isPaid: boolean;
  annualQuota: number;
}

export interface SaveGradeLeaveDto {
  gradeId: number;
  leaveTypeId: number;
  annualQuota: number;
}

export interface LeaveQuery extends PagedParams {
  employeeId?: number;
  departmentId?: number;
  leaveTypeId?: number;
  status?: LeaveStatus | '';
  year?: number;
  fromDate?: string;
  toDate?: string;
}

export interface EmployeeLeaveDto {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  leaveTypeId: number;
  leaveTypeName: string;
  isPaid: boolean;
  startDate: string;
  endDate: string;
  totalDays: number;
  isHalfDay: boolean;
  halfDaySession?: string | null;
  reason?: string | null;
  status: LeaveStatus;
  approvedById: number;
  approvedByName?: string | null;
  actionedAt?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
}

export interface ApplyLeaveDto {
  employeeId?: number | null;
  leaveTypeId: number;
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  halfDaySession?: string | null;
  reason?: string | null;
}

export interface LeaveBalanceItemDto {
  leaveTypeId: number;
  leaveTypeName: string;
  isPaid: boolean;
  isCarryForwardable: boolean;
  maxCarryForwardDays: number;
  annualQuota: number;
  carriedForward: number;
  totalEntitled: number;
  used: number;
  pending: number;
  encashed: number;
  remaining: number;
}

export interface LeaveBalanceResponseDto {
  employeeId: number;
  employeeName: string;
  year: number;
  balances: LeaveBalanceItemDto[];
}

export interface LeaveForwardDto {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  leaveTypeId: number;
  leaveTypeName: string;
  fromYear: number;
  toYear: number;
  carriedDays: number;
}

export interface CarryForwardResultDto {
  fromYear: number;
  toYear: number;
  employeesProcessed: number;
  recordsCreated: number;
}

export interface LeaveEncashDto {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  leaveTypeId: number;
  leaveTypeName: string;
  days: number;
  amount: number;
  encashDate: string;
  isPaid: boolean;
  payrollRunId?: number | null;
}

export interface CreateLeaveEncashDto {
  employeeId: number;
  leaveTypeId: number;
  days: number;
  encashDate?: string;
}

export const leaveApi = {
  getPaged: (params: LeaveQuery) =>
    api
      .get<ApiResponse<PagedResult<EmployeeLeaveDto>>>('/leaves', {
        params: { ...params, status: params.status || undefined },
      })
      .then((r) => r.data),

  getMy: (params: LeaveQuery) =>
    api
      .get<ApiResponse<PagedResult<EmployeeLeaveDto>>>('/leaves/my', {
        params: { ...params, status: params.status || undefined },
      })
      .then((r) => r.data),

  getPendingApprovals: (params: LeaveQuery) =>
    api
      .get<ApiResponse<PagedResult<EmployeeLeaveDto>>>('/leaves/pending-approvals', {
        params: { ...params, status: undefined },
      })
      .then((r) => r.data),

  getBalance: (employeeId: number, year?: number) =>
    api
      .get<ApiResponse<LeaveBalanceResponseDto>>(`/leaves/balance/${employeeId}`, {
        params: { year },
      })
      .then((r) => r.data),

  getMyBalance: (year?: number) =>
    api
      .get<ApiResponse<LeaveBalanceResponseDto>>('/leaves/my-balance', {
        params: { year },
      })
      .then((r) => r.data),

  apply: (dto: ApplyLeaveDto) =>
    api.post<ApiResponse<EmployeeLeaveDto>>('/leaves', dto).then((r) => r.data),

  approve: (id: number) =>
    api.post<ApiResponse<EmployeeLeaveDto>>(`/leaves/${id}/approve`).then((r) => r.data),

  reject: (id: number, rejectionReason: string) =>
    api
      .post<ApiResponse<EmployeeLeaveDto>>(`/leaves/${id}/reject`, { rejectionReason })
      .then((r) => r.data),

  cancel: (id: number) =>
    api.post<ApiResponse<EmployeeLeaveDto>>(`/leaves/${id}/cancel`).then((r) => r.data),

  // Grade Leaves
  getGradeLeaves: (gradeId?: number) =>
    api
      .get<ApiResponse<GradeLeaveDto[]>>('/grade-leaves', { params: { gradeId } })
      .then((r) => r.data),

  createGradeLeave: (dto: SaveGradeLeaveDto) =>
    api.post<ApiResponse<GradeLeaveDto>>('/grade-leaves', dto).then((r) => r.data),

  updateGradeLeave: (id: number, dto: SaveGradeLeaveDto) =>
    api.put<ApiResponse<GradeLeaveDto>>(`/grade-leaves/${id}`, dto).then((r) => r.data),

  deleteGradeLeave: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/grade-leaves/${id}`).then((r) => r.data),

  // Carry Forward
  getForwards: (params: PagedParams & { year?: number; employeeId?: number }) =>
    api
      .get<ApiResponse<PagedResult<LeaveForwardDto>>>('/leave-forwards', { params })
      .then((r) => r.data),

  runCarryForward: (fromYear: number) =>
    api
      .post<ApiResponse<CarryForwardResultDto>>('/leave-forwards/carry-forward', { fromYear })
      .then((r) => r.data),

  // Encashments
  getEncashments: (params: PagedParams & { employeeId?: number }) =>
    api
      .get<ApiResponse<PagedResult<LeaveEncashDto>>>('/leave-encashments', { params })
      .then((r) => r.data),

  createEncashment: (dto: CreateLeaveEncashDto) =>
    api.post<ApiResponse<LeaveEncashDto>>('/leave-encashments', dto).then((r) => r.data),
};
