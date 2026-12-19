import api from '@/lib/api';
import type { ApiResponse } from '@/types/api';

export interface RoleDto {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  userCount: number;
  permissions: string[];
}

export interface PermissionGroupDto {
  module: string;
  permissions: string[];
}

export interface CreateRoleDto {
  name: string;
  description: string;
}

export interface UpdateRoleDto {
  name: string;
  description: string;
  isActive: boolean;
}

export const roleAdminApi = {
  getAll: () =>
    api.get<ApiResponse<RoleDto[]>>('/roles').then((r) => r.data),

  getCatalog: () =>
    api.get<ApiResponse<PermissionGroupDto[]>>('/roles/permissions-catalog').then((r) => r.data),

  create: (dto: CreateRoleDto) =>
    api.post<ApiResponse<RoleDto>>('/roles', dto).then((r) => r.data),

  update: (id: number, dto: UpdateRoleDto) =>
    api.put<ApiResponse<RoleDto>>(`/roles/${id}`, dto).then((r) => r.data),

  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/roles/${id}`).then((r) => r.data),

  setPermissions: (id: number, codes: string[]) =>
    api.put<ApiResponse<RoleDto>>(`/roles/${id}/permissions`, { codes }).then((r) => r.data),
};
