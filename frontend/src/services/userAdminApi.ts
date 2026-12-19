import api from '@/lib/api';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export interface UserRoleSummaryDto {
  id: number;
  name: string;
}

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  isActive: boolean;
  employeeId?: number | null;
  employeeCode?: string | null;
  employeeName?: string | null;
  roles: UserRoleSummaryDto[];
  createdAt: string;
}

export interface UserQuery extends PagedParams {
  isActive?: boolean;
}

export interface CreateUserDto {
  fullName: string;
  email: string;
  password: string;
  employeeId?: number | null;
  roleIds: number[];
}

export const userAdminApi = {
  getPaged: (params: UserQuery) =>
    api.get<ApiResponse<PagedResult<UserDto>>>('/users', { params }).then((r) => r.data),

  create: (dto: CreateUserDto) =>
    api.post<ApiResponse<UserDto>>('/users', dto).then((r) => r.data),

  updateRoles: (id: number, roleIds: number[]) =>
    api.put<ApiResponse<UserDto>>(`/users/${id}/roles`, { roleIds }).then((r) => r.data),

  suspend: (id: number) =>
    api.post<ApiResponse<null>>(`/users/${id}/suspend`).then((r) => r.data),

  activate: (id: number) =>
    api.post<ApiResponse<null>>(`/users/${id}/activate`).then((r) => r.data),

  resetPassword: (id: number, newPassword: string) =>
    api.post<ApiResponse<null>>(`/users/${id}/reset-password`, { newPassword }).then((r) => r.data),

  linkEmployee: (id: number, employeeId: number | null) =>
    api.put<ApiResponse<UserDto>>(`/users/${id}/employee`, { employeeId }).then((r) => r.data),
};
