import api from '@/lib/api';

export interface DepartmentDto {
  id: number;
  name: string;
  companyId: number;
  companyName: string;
  parentId: number | null;
  parentName: string;
}

export interface CreateDepartmentDto {
  name: string;
  companyId: number;
  parentId?: number;
}

export interface UpdateDepartmentDto {
  name: string;
  companyId: number;
  parentId?: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors: string[];
}

export const departmentApi = {
  getAll: () =>
    api.get<ApiResponse<DepartmentDto[]>>('/departments').then(r => r.data),
  getById: (id: number) =>
    api.get<ApiResponse<DepartmentDto>>(`/departments/${id}`).then(r => r.data),
  create: (dto: CreateDepartmentDto) =>
    api.post<ApiResponse<DepartmentDto>>('/departments', dto).then(r => r.data),
  update: (id: number, dto: UpdateDepartmentDto) =>
    api.put<ApiResponse<DepartmentDto>>(`/departments/${id}`, dto).then(r => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/departments/${id}`).then(r => r.data),
};
