import api from '@/lib/api';
import type { ApiResponse } from '@/types/api';

export interface SystemHealthDto {
  status: string;
  database: boolean;
  storageWritable: boolean;
  lastFinalPayroll?: string | null;
  pendingNotifications: number;
  version: string;
  timestampUtc: string;
}

export interface SampleSeedResultDto {
  companiesCreated: number;
  departmentsCreated: number;
  designationsCreated: number;
  gradesCreated: number;
  employeesCreated: number;
  attendanceRecordsCreated: number;
  loansCreated: number;
  advancesCreated: number;
  leavesCreated: number;
}

export const systemApi = {
  health: () => api.get<ApiResponse<SystemHealthDto>>('/system/health').then((r) => r.data),
  seedSampleData: () =>
    api.post<ApiResponse<SampleSeedResultDto>>('/system/seed-sample-data').then((r) => r.data),
};
