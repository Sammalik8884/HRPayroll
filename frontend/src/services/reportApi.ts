import api from '@/lib/api';
import { downloadFile } from '@/utils/download';
import type { ApiResponse } from '@/types/api';

export type ReportColumnKind = 'Text' | 'Number' | 'Money' | 'Date';

export interface ReportColumn {
  key: string;
  header: string;
  kind: ReportColumnKind;
}

export interface ReportDefinition {
  key: string;
  title: string;
  category: string;
  requiredPermission: string;
  params: string[];
}

export interface ReportParameters {
  date?: string;
  year?: number;
  month?: number;
  runId?: number;
  departmentId?: number;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface ReportPreviewDto {
  key: string;
  title: string;
  subtitle: string;
  columns: ReportColumn[];
  rows: Array<Array<string | number | boolean | null>>;
  totals?: Array<string | number | boolean | null> | null;
  totalRows: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const reportApi = {
  getCatalog: () =>
    api.get<ApiResponse<ReportDefinition[]>>('/reports/catalog').then((r) => r.data),

  preview: (key: string, params: ReportParameters) =>
    api.get<ApiResponse<ReportPreviewDto>>(`/reports/${key}`, { params }).then((r) => r.data),

  downloadCsv: (key: string, params: ReportParameters) =>
    downloadFile(`/reports/${key}/csv`, params as Record<string, unknown>, `${key}.csv`),

  downloadExcel: (key: string, params: ReportParameters) =>
    downloadFile(`/reports/${key}/xlsx`, params as Record<string, unknown>, `${key}.xlsx`),

  downloadPdf: (key: string, params: ReportParameters) =>
    downloadFile(`/reports/${key}/pdf`, params as Record<string, unknown>, `${key}.pdf`),
};
