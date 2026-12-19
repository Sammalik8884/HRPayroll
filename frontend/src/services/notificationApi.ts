import api from '@/lib/api';
import type { ApiResponse, PagedParams, PagedResult } from '@/types/api';

export interface NotificationDto {
  id: number;
  title: string;
  message: string;
  type: string;
  link?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export const notificationApi = {
  getPaged: (params: PagedParams & { unreadOnly?: boolean }) =>
    api
      .get<ApiResponse<PagedResult<NotificationDto>>>('/notifications', { params })
      .then((r) => r.data),

  getUnreadCount: () =>
    api.get<ApiResponse<number>>('/notifications/unread-count').then((r) => r.data),

  markRead: (id: number) =>
    api.post<ApiResponse<unknown>>(`/notifications/${id}/read`).then((r) => r.data),

  markAllRead: () =>
    api.post<ApiResponse<unknown>>('/notifications/read-all').then((r) => r.data),

  remove: (id: number) =>
    api.delete<ApiResponse<unknown>>(`/notifications/${id}`).then((r) => r.data),
};
