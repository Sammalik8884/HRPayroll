import { useCallback, useState } from 'react';
import { useDebounce } from './useDebounce';

export function usePagedList<TFilters extends Record<string, unknown>>(
  initialFilters: TFilters,
  initialPageSize = 20
) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [search, setSearchState] = useState('');
  const [filters, setFiltersState] = useState<TFilters>(initialFilters);
  const debouncedSearch = useDebounce(search, 350);

  const setSearch = useCallback((val: string) => {
    setSearchState(val);
    setPage(1);
  }, []);

  const setFilter = useCallback(<K extends keyof TFilters>(key: K, value: TFilters[K]) => {
    setFiltersState((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(initialFilters);
    setSearchState('');
    setPage(1);
  }, [initialFilters]);

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setPage(1);
  }, []);

  return {
    page,
    setPage,
    pageSize,
    setPageSize: handlePageSizeChange,
    search,
    debouncedSearch,
    setSearch,
    filters,
    setFilter,
    resetFilters,
  };
}
