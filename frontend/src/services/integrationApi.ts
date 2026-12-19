import api from '@/lib/api';
import type { ApiResponse } from '@/types/api';

export type SyncStatus = 'StandaloneRecorded' | 'Pending' | 'Synced' | 'DisbursedInErp' | 'Failed';

export interface IntegrationConnectionDto {
  id: number;
  companyId: number;
  targetProduct: string;
  externalTenantId: string;
  externalCompanyName: string;
  baseApiUrl: string;
  returnPortalUrl: string;
  isEnabled: boolean;
  autoPushFinances: boolean;
  lastConnectedAt?: string | null;
  lastSyncAt?: string | null;
  lastSyncStatus?: string | null;
  lastSyncError?: string | null;
}

export interface FinanceSyncEventDto {
  id: number;
  idempotencyKey: string;
  eventType: string;
  referenceCode: string;
  currency: string;
  grossAmount: number;
  netDisbursementAmount: number;
  statutoryLiabilitiesAmount: number;
  recoveriesAmount: number;
  syncStatus: SyncStatus;
  externalVoucherNumber?: string | null;
  externalDisbursementRef?: string | null;
  externalPaymentStatus?: string | null;
  externalChequeOrBankRef?: string | null;
  createdAt: string;
  syncedAt?: string | null;
  disbursedAt?: string | null;
  attemptCount: number;
  lastError?: string | null;
}

export interface IntegrationStatusDto {
  isConnected: boolean;
  mode: 'Standalone' | 'Connected';
  companyId: number;
  companyName: string;
  connection?: IntegrationConnectionDto | null;
  totalEvents: number;
  pendingEvents: number;
  syncedEvents: number;
  disbursedEvents: number;
  failedEvents: number;
  totalGross: number;
  totalNetDisbursement: number;
  recentEvents: FinanceSyncEventDto[];
}

export interface PushPendingResultDto {
  attempted: number;
  succeeded: number;
  failed: number;
  backfilledEvents: number;
}

export interface SsoSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  userId: number;
  fullName: string;
  email: string;
  companyId?: number | null;
  companyName?: string | null;
  returnPortalUrl?: string | null;
  connectedProduct?: string | null;
  roles: string[];
  permissions: string[];
}

export const integrationApi = {
  status: () => api.get<ApiResponse<IntegrationStatusDto>>('/integrations/status').then((r) => r.data),
  updateConnection: (data: { isEnabled?: boolean; autoPushFinances?: boolean }) =>
    api.put<ApiResponse<IntegrationConnectionDto>>('/integrations/connection', data).then((r) => r.data),
  pushPending: () => api.post<ApiResponse<PushPendingResultDto>>('/integrations/push-pending').then((r) => r.data),
  redeemSso: (ticket: string) =>
    api.post<ApiResponse<SsoSession>>('/integrations/sso/redeem', { ticket }).then((r) => r.data),
};

export const EVENT_LABELS: Record<string, string> = {
  PAYROLL_RUN_FINALIZED: 'Payroll run',
  ADVANCE_APPROVED: 'Salary advance',
  LOAN_ISSUED: 'Employee loan',
  SETTLEMENT_FINALIZED: 'Final settlement',
};
