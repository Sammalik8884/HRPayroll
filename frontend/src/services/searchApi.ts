import api from '@/lib/api';
import type { ApiResponse } from '@/types/api';

export interface SearchResultDto {
  type: string;
  id: number;
  title: string;
  subtitle: string;
  link: string;
}

export const searchApi = {
  search: (q: string) =>
    api.get<ApiResponse<SearchResultDto[]>>('/search', { params: { q } }).then((r) => r.data),
};
