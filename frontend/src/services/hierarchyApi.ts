import api from '@/lib/api';
import type { ApiResponse } from '@/types/api';

export interface OrgTreeNodeDto {
  id: number;
  name: string;
  employeeCode: string;
  designation: string;
  department: string;
  managerId?: number | null;
  level: number;
  directReportCount: number;
}

export interface ManagerChainItemDto {
  id: number;
  name: string;
  employeeCode: string;
  designation: string;
  level: number;
}

export interface HierarchyReportItemDto {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentName: string;
  designationName: string;
  reportingManagerId?: number | null;
  isActive: boolean;
}

export interface HierarchyPrivilegeDto {
  employeeId: number;
  employeeName: string;
  canApproveLeave: boolean;
  canApproveAdvance: boolean;
  canApproveLoan: boolean;
}

export const hierarchyApi = {
  getOrgTree: (rootId?: number) =>
    api.get<ApiResponse<OrgTreeNodeDto[]>>('/hierarchy/org-tree', { params: { rootId } }).then((r) => r.data),

  assignManager: (employeeId: number, managerId: number | null) =>
    api.put<ApiResponse<null>>(`/hierarchy/employees/${employeeId}/manager`, { managerId }).then((r) => r.data),

  bulkAssign: (managerId: number | null, employeeIds: number[]) =>
    api.post<ApiResponse<null>>('/hierarchy/bulk-assign', { managerId, employeeIds }).then((r) => r.data),

  getDirectReports: (managerId: number) =>
    api.get<ApiResponse<HierarchyReportItemDto[]>>(`/hierarchy/${managerId}/direct-reports`).then((r) => r.data),

  getAllReports: (managerId: number) =>
    api.get<ApiResponse<HierarchyReportItemDto[]>>(`/hierarchy/${managerId}/all-reports`).then((r) => r.data),

  getManagers: (employeeId: number) =>
    api.get<ApiResponse<ManagerChainItemDto[]>>(`/hierarchy/${employeeId}/managers`).then((r) => r.data),

  getPrivilege: (employeeId: number) =>
    api.get<ApiResponse<HierarchyPrivilegeDto>>(`/hierarchy/privileges/${employeeId}`).then((r) => r.data),

  setPrivilege: (employeeId: number, dto: Omit<HierarchyPrivilegeDto, 'employeeId' | 'employeeName'>) =>
    api.put<ApiResponse<HierarchyPrivilegeDto>>(`/hierarchy/privileges/${employeeId}`, dto).then((r) => r.data),
};
