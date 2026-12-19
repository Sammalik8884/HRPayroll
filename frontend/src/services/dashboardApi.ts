import api from '@/lib/api';
import type { ApiResponse } from '@/types/api';

export interface DashboardSummaryDto {
  activeEmployees: number;
  presentToday: number;
  lateToday: number;
  onLeaveToday: number;
  pendingLeaves: number;
  pendingAdvances: number;
  loansOutstanding: number;
  newHiresThisMonth: number;
  lastPayrollNet?: number | null;
  lastPayrollYear?: number | null;
  lastPayrollMonth?: number | null;
}

export interface DashboardTrendsDto {
  payrollRuns: Array<{
    year: number;
    month: number;
    label: string;
    totalGross: number;
    totalNet: number;
    employeeCount: number;
  }>;
  departmentHeadcount: Array<{
    departmentName: string;
    count: number;
  }>;
  attendanceLast7Days: Array<{
    date: string;
    label: string;
    present: number;
    absent: number;
    leave: number;
  }>;
}

export const dashboardApi = {
  getSummary: () =>
    api.get<ApiResponse<DashboardSummaryDto>>('/dashboard/summary').then((r) => r.data),

  getTrends: () =>
    api.get<ApiResponse<DashboardTrendsDto>>('/dashboard/trends').then((r) => r.data),
};
