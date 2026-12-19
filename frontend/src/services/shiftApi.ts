import api from '@/lib/api';

// Note: backend uses TimeOnly but JSON serializes as "HH:mm:ss" string
export interface ShiftDto {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  lateAfterMinutes: number;
  halfDayMinutes: number;
  standardHours: number;
  isActive: boolean;
}

export interface CreateShiftDto {
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  lateAfterMinutes: number;
  halfDayMinutes: number;
  standardHours: number;
}

export interface UpdateShiftDto {
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  lateAfterMinutes: number;
  halfDayMinutes: number;
  standardHours: number;
  isActive: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors: string[];
}

export const shiftApi = {
  getAll: () =>
    api.get<ApiResponse<ShiftDto[]>>('/shifts').then(r => r.data),
  getById: (id: number) =>
    api.get<ApiResponse<ShiftDto>>(`/shifts/${id}`).then(r => r.data),
  create: (dto: CreateShiftDto) =>
    api.post<ApiResponse<ShiftDto>>('/shifts', dto).then(r => r.data),
  update: (id: number, dto: UpdateShiftDto) =>
    api.put<ApiResponse<ShiftDto>>(`/shifts/${id}`, dto).then(r => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/shifts/${id}`).then(r => r.data),
};
