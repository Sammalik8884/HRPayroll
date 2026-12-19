import api from '@/lib/api';

export interface SectionDto {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  departmentId: number;
  departmentName: string;
}

export interface CreateSectionDto {
  name: string;
  description: string;
  isActive: boolean;
  departmentId: number;
}

export interface UpdateSectionDto {
  name: string;
  description: string;
  isActive: boolean;
  departmentId: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors: string[];
}

export const sectionApi = {
  getAll: () =>
    api.get<ApiResponse<SectionDto[]>>('/sections').then(r => r.data),
  getById: (id: number) =>
    api.get<ApiResponse<SectionDto>>(`/sections/${id}`).then(r => r.data),
  create: (dto: CreateSectionDto) =>
    api.post<ApiResponse<SectionDto>>('/sections', dto).then(r => r.data),
  update: (id: number, dto: UpdateSectionDto) =>
    api.put<ApiResponse<SectionDto>>(`/sections/${id}`, dto).then(r => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/sections/${id}`).then(r => r.data),
};
