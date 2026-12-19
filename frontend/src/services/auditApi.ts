import api from '@/lib/api';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export interface AuditLogQuery extends PagedParams {
  entityName?: string;
  action?: string;
  changedBy?: string;
  entityId?: string;
  fromDate?: string;
  toDate?: string;
}

export interface AuditLogDto {
  id: number;
  entityName: string;
  entityId: string;
  action: string;
  changedBy: string;
  changedAt: string;
  oldValues?: string | null;
  newValues: string;
}

export const auditApi = {
  getPaged: (params: AuditLogQuery) =>
    api.get<ApiResponse<PagedResult<AuditLogDto>>>('/audit-logs', { params }).then((r) => r.data),

  getEntities: () =>
    api.get<ApiResponse<string[]>>('/audit-logs/entities').then((r) => r.data),
};
