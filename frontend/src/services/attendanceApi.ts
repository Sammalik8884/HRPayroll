import api from '@/lib/api';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'HalfDay'
  | 'Leave'
  | 'Holiday'
  | 'WeekOff';

export interface AttendanceQuery extends PagedParams {
  employeeId?: number;
  departmentId?: number;
  fromDate?: string;
  toDate?: string;
  status?: AttendanceStatus | '';
}

export interface AttendanceDto {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  attendanceDate: string;
  timeIn?: string | null;
  timeOut?: string | null;
  status: AttendanceStatus;
  workHours?: number | null;
  otHours?: number | null;
  lateMinutes: number;
  shiftId: number;
  shiftName: string;
  isManualEntry: boolean;
  remarks?: string | null;
}

export interface MarkAttendanceDto {
  employeeId: number;
  attendanceDate: string;
  timeIn?: string | null;
  timeOut?: string | null;
  shiftId?: number | null;
  status?: AttendanceStatus | null;
  remarks?: string | null;
}

export interface BulkAttendanceItemDto {
  employeeId: number;
  timeIn?: string | null;
  timeOut?: string | null;
  shiftId?: number | null;
  status?: AttendanceStatus | null;
  remarks?: string | null;
}

export interface BulkAttendanceDto {
  attendanceDate: string;
  items: BulkAttendanceItemDto[];
}

export interface UpdateAttendanceDto {
  timeIn?: string | null;
  timeOut?: string | null;
  shiftId?: number | null;
  status?: AttendanceStatus | null;
  remarks?: string | null;
}

export interface BulkAttendanceResultDto {
  processedCount: number;
  createdCount: number;
  updatedCount: number;
}

export interface BiometricRowErrorDto {
  rowNumber: number;
  employeeCode?: string | null;
  message: string;
}

export interface BiometricUploadResultDto {
  totalRows: number;
  processedCount: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: BiometricRowErrorDto[];
}

export interface AttendanceCalendarDayDto {
  date: string;
  dayName: string;
  isWeekend: boolean;
  isHoliday: boolean;
  holidayName?: string | null;
  status?: AttendanceStatus | null;
  timeIn?: string | null;
  timeOut?: string | null;
  workHours?: number | null;
  otHours?: number | null;
  lateMinutes: number;
  shiftName?: string | null;
}

export interface MonthlyAttendanceSummaryDto {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  halfDays: number;
  leaveDays: number;
  holidayDays: number;
  weekOffDays: number;
  totalWorkHours: number;
  totalOTHours: number;
  totalLateMinutes: number;
}

export interface DailyAttendanceSummaryDto {
  date: string;
  totalActiveEmployees: number;
  markedCount: number;
  presentCount: number;
  lateCount: number;
  halfDayCount: number;
  leaveCount: number;
  absentCount: number;
  holidayCount: number;
  weekOffCount: number;
  unmarkedCount: number;
}

export interface MarkHolidaysResultDto {
  datesProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
}

export interface RamzanShiftMapDto {
  id: number;
  ramzanSettingId: number;
  originalShiftId?: number | null;
  originalShiftName?: string | null;
  shiftId: number;
  shiftName: string;
  startTime: string;
  endTime: string;
  standardHours: number;
}

export interface RamzanSettingDto {
  id: number;
  year: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  shiftMappings: RamzanShiftMapDto[];
}

export interface SaveRamzanSettingDto {
  year: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface RosterQuery extends PagedParams {
  employeeId?: number;
  departmentId?: number;
  shiftId?: number;
  activeOnDate?: string;
}

export interface RosterDto {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  shiftId: number;
  shiftName: string;
  shiftStartTime: string;
  shiftEndTime: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface GenerateRotationResultDto {
  employeesProcessed: number;
  rostersCreated: number;
  overlappingRostersReplaced: number;
}

export function toTimeOnlyPayload(val?: string | null): string | null {
  if (!val || !val.trim()) return null;
  const trimmed = val.trim();
  return trimmed.length === 5 ? `${trimmed}:00` : trimmed;
}

export function fmtTimeShort(val?: string | null): string {
  if (!val) return '—';
  return val.slice(0, 5);
}

export const attendanceApi = {
  getPaged: (params: AttendanceQuery) =>
    api
      .get<ApiResponse<PagedResult<AttendanceDto>>>('/attendance', {
        params: {
          ...params,
          status: params.status || undefined,
        },
      })
      .then((r) => r.data),

  mark: (dto: MarkAttendanceDto) =>
    api
      .post<ApiResponse<AttendanceDto>>('/attendance/mark', {
        ...dto,
        timeIn: toTimeOnlyPayload(dto.timeIn),
        timeOut: toTimeOnlyPayload(dto.timeOut),
      })
      .then((r) => r.data),

  bulkMark: (dto: BulkAttendanceDto) =>
    api
      .post<ApiResponse<BulkAttendanceResultDto>>('/attendance/bulk', {
        attendanceDate: dto.attendanceDate,
        items: dto.items.map((i) => ({
          ...i,
          timeIn: toTimeOnlyPayload(i.timeIn),
          timeOut: toTimeOnlyPayload(i.timeOut),
        })),
      })
      .then((r) => r.data),

  update: (id: number, dto: UpdateAttendanceDto) =>
    api
      .put<ApiResponse<AttendanceDto>>(`/attendance/${id}`, {
        ...dto,
        timeIn: toTimeOnlyPayload(dto.timeIn),
        timeOut: toTimeOnlyPayload(dto.timeOut),
      })
      .then((r) => r.data),

  remove: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/attendance/${id}`).then((r) => r.data),

  upload: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api
      .post<ApiResponse<BiometricUploadResultDto>>('/attendance/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  getCalendar: (employeeId: number, year: number, month: number) =>
    api
      .get<ApiResponse<AttendanceCalendarDayDto[]>>('/attendance/calendar', {
        params: { employeeId, year, month },
      })
      .then((r) => r.data),

  getMyCalendar: (year: number, month: number) =>
    api
      .get<ApiResponse<AttendanceCalendarDayDto[]>>('/attendance/my-calendar', {
        params: { year, month },
      })
      .then((r) => r.data),

  myPunch: (remarks?: string) =>
    api
      .post<ApiResponse<AttendanceDto>>('/attendance/my-punch', {
        remarks: remarks || undefined,
      })
      .then((r) => r.data),

  getMonthlySummary: (params: PagedParams & { year: number; month: number; departmentId?: number }) =>
    api
      .get<ApiResponse<PagedResult<MonthlyAttendanceSummaryDto>>>('/attendance/monthly-summary', { params })
      .then((r) => r.data),

  getDailySummary: (date: string, departmentId?: number) =>
    api
      .get<ApiResponse<DailyAttendanceSummaryDto>>('/attendance/daily-summary', {
        params: { date, departmentId },
      })
      .then((r) => r.data),

  markHolidays: (year: number, month?: number) =>
    api
      .post<ApiResponse<MarkHolidaysResultDto>>('/attendance/mark-holidays', {
        year,
        month: month || null,
      })
      .then((r) => r.data),

  // Ramzan
  getRamzanSettings: () =>
    api.get<ApiResponse<RamzanSettingDto[]>>('/ramzan-settings').then((r) => r.data),

  createRamzanSetting: (dto: SaveRamzanSettingDto) =>
    api.post<ApiResponse<RamzanSettingDto>>('/ramzan-settings', dto).then((r) => r.data),

  updateRamzanSetting: (id: number, dto: SaveRamzanSettingDto) =>
    api.put<ApiResponse<RamzanSettingDto>>(`/ramzan-settings/${id}`, dto).then((r) => r.data),

  deleteRamzanSetting: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/ramzan-settings/${id}`).then((r) => r.data),

  addRamzanShiftMap: (ramzanId: number, dto: { originalShiftId?: number | null; shiftId: number }) =>
    api
      .post<ApiResponse<RamzanShiftMapDto>>(`/ramzan-settings/${ramzanId}/shifts`, dto)
      .then((r) => r.data),

  removeRamzanShiftMap: (ramzanId: number, mapId: number) =>
    api
      .delete<ApiResponse<unknown>>(`/ramzan-settings/${ramzanId}/shifts/${mapId}`)
      .then((r) => r.data),

  // Rosters
  getRosters: (params: RosterQuery) =>
    api.get<ApiResponse<PagedResult<RosterDto>>>('/rosters', { params }).then((r) => r.data),

  assignRoster: (dto: {
    employeeId: number;
    shiftId: number;
    startDate: string;
    endDate: string;
    isActive: boolean;
  }) => api.post<ApiResponse<RosterDto>>('/rosters', dto).then((r) => r.data),

  generateRotation: (dto: {
    employeeIds: number[];
    shiftIds: number[];
    startDate: string;
    endDate: string;
    rotationWeeks: number;
  }) =>
    api
      .post<ApiResponse<GenerateRotationResultDto>>('/rosters/generate-rotation', dto)
      .then((r) => r.data),

  deleteRoster: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/rosters/${id}`).then((r) => r.data),
};
