import api from '@/lib/api';

export interface EmployeeStatusDto {
  id: number;
  name: string;
}

export interface CreateEmployeeStatusDto {
  name: string;
}

export interface UpdateEmployeeStatusDto {
  name: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors: string[];
}

export const employeeStatusApi = {
  getAll: () =>
    api.get<ApiResponse<EmployeeStatusDto[]>>('/employeestatus').then(r => r.data),
  getById: (id: number) =>
    api.get<ApiResponse<EmployeeStatusDto>>(`/employeestatus/${id}`).then(r => r.data),
  create: (dto: CreateEmployeeStatusDto) =>
    api.post<ApiResponse<EmployeeStatusDto>>('/employeestatus', dto).then(r => r.data),
  update: (id: number, dto: UpdateEmployeeStatusDto) =>
    api.put<ApiResponse<EmployeeStatusDto>>(`/employeestatus/${id}`, dto).then(r => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/employeestatus/${id}`).then(r => r.data),
};
