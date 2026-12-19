import api from '@/lib/api';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

// GeoLocations
export interface GeoNodeDto {
  id: number;
  name: string;
  type: string;
  parentId?: number | null;
  level: number;
  path: string;
}

export interface GeoLocationDto {
  id: number;
  name: string;
  type: string;
  parentId?: number | null;
  parentName?: string | null;
}

export interface SaveGeoLocationDto {
  name: string;
  type: string;
  parentId?: number | null;
}

export const geoLocationsApi = {
  getTree: () => api.get<ApiResponse<GeoNodeDto[]>>('/geo-locations/tree').then((r) => r.data),
  create: (dto: SaveGeoLocationDto) => api.post<ApiResponse<GeoLocationDto>>('/geo-locations', dto).then((r) => r.data),
  update: (id: number, dto: SaveGeoLocationDto) => api.put<ApiResponse<GeoLocationDto>>(`/geo-locations/${id}`, dto).then((r) => r.data),
  remove: (id: number) => api.delete<ApiResponse<null>>(`/geo-locations/${id}`).then((r) => r.data),
};

// Locations
export interface LocationDto {
  id: number;
  name: string;
  address: string;
  geoLocationId: number;
  geoLocationName: string;
  isActive: boolean;
}

export interface LocationQuery extends PagedParams {
  geoLocationId?: number;
  isActive?: boolean;
}

export interface CreateLocationDto {
  name: string;
  address: string;
  geoLocationId: number;
}

export interface UpdateLocationDto extends CreateLocationDto {
  isActive: boolean;
}

export const locationsApi = {
  getPaged: (params: LocationQuery) =>
    api.get<ApiResponse<PagedResult<LocationDto>>>('/locations', { params }).then((r) => r.data),
  create: (dto: CreateLocationDto) =>
    api.post<ApiResponse<LocationDto>>('/locations', dto).then((r) => r.data),
  update: (id: number, dto: UpdateLocationDto) =>
    api.put<ApiResponse<LocationDto>>(`/locations/${id}`, dto).then((r) => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/locations/${id}`).then((r) => r.data),
};

// Department Locations
export interface DepartmentLocationItemDto {
  locationId: number;
  locationName: string;
  address: string;
  geoLocationName: string;
}

export const departmentLocationsApi = {
  getByDepartment: (deptId: number) =>
    api.get<ApiResponse<DepartmentLocationItemDto[]>>(`/departments/${deptId}/locations`).then((r) => r.data),
  set: (deptId: number, locationIds: number[]) =>
    api.put<ApiResponse<DepartmentLocationItemDto[]>>(`/departments/${deptId}/locations`, { locationIds }).then((r) => r.data),
};

// Leave Types
export interface LeaveTypeDto {
  id: number;
  name: string;
  isPaid: boolean;
  isCarryForwardable: boolean;
  maxCarryForwardDays: number;
}

export interface SaveLeaveTypeDto {
  name: string;
  isPaid: boolean;
  isCarryForwardable: boolean;
  maxCarryForwardDays: number;
}

export const leaveTypesApi = {
  getPaged: (params: PagedParams) =>
    api.get<ApiResponse<PagedResult<LeaveTypeDto>>>('/leave-types', { params }).then((r) => r.data),
  create: (dto: SaveLeaveTypeDto) =>
    api.post<ApiResponse<LeaveTypeDto>>('/leave-types', dto).then((r) => r.data),
  update: (id: number, dto: SaveLeaveTypeDto) =>
    api.put<ApiResponse<LeaveTypeDto>>(`/leave-types/${id}`, dto).then((r) => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/leave-types/${id}`).then((r) => r.data),
};

// Public Holidays
export interface PublicHolidayDto {
  id: number;
  name: string;
  date: string;
  isRecurringYearly: boolean;
}

export interface PublicHolidayQuery extends PagedParams {
  year?: number;
}

export interface SavePublicHolidayDto {
  name: string;
  date: string;
  isRecurringYearly: boolean;
}

export const publicHolidaysApi = {
  getPaged: (params: PublicHolidayQuery) =>
    api.get<ApiResponse<PagedResult<PublicHolidayDto>>>('/public-holidays', { params }).then((r) => r.data),
  create: (dto: SavePublicHolidayDto) =>
    api.post<ApiResponse<PublicHolidayDto>>('/public-holidays', dto).then((r) => r.data),
  update: (id: number, dto: SavePublicHolidayDto) =>
    api.put<ApiResponse<PublicHolidayDto>>(`/public-holidays/${id}`, dto).then((r) => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/public-holidays/${id}`).then((r) => r.data),
};

// Fiscal Calendars
export interface FiscalCalendarDto {
  id: number;
  year: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface SaveFiscalCalendarDto {
  year: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export const fiscalCalendarsApi = {
  getPaged: (params: PagedParams) =>
    api.get<ApiResponse<PagedResult<FiscalCalendarDto>>>('/fiscal-calendars', { params }).then((r) => r.data),
  create: (dto: SaveFiscalCalendarDto) =>
    api.post<ApiResponse<FiscalCalendarDto>>('/fiscal-calendars', dto).then((r) => r.data),
  update: (id: number, dto: SaveFiscalCalendarDto) =>
    api.put<ApiResponse<FiscalCalendarDto>>(`/fiscal-calendars/${id}`, dto).then((r) => r.data),
  setCurrent: (id: number) =>
    api.post<ApiResponse<FiscalCalendarDto>>(`/fiscal-calendars/${id}/set-current`).then((r) => r.data),
  remove: (id: number) =>
    api.delete<ApiResponse<null>>(`/fiscal-calendars/${id}`).then((r) => r.data),
};

// System Defaults
export interface SystemDefaultDto {
  key: string;
  value: string;
}

export const systemDefaultsApi = {
  getAll: () =>
    api.get<ApiResponse<SystemDefaultDto[]>>('/system-defaults').then((r) => r.data),
  bulkUpsert: (items: SystemDefaultDto[]) =>
    api.put<ApiResponse<SystemDefaultDto[]>>('/system-defaults', { items }).then((r) => r.data),
};
