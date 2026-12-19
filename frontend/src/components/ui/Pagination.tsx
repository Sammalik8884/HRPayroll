import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

function getPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | 'ellipsis'> = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  if (totalCount === 0) return null;

  const safeTotal = Math.max(1, totalPages);
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalCount);

  return (
    <div className="ui-pagination">
      <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.6)' }}>
        Showing {startItem}–{endItem} of {totalCount}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        {!isMobile && onPageSizeChange && (
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="ui-select"
            style={{ width: 'auto', minHeight: 36, padding: '4px 10px', fontSize: 13 }}
          >
            {[10, 20, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s} / page
              </option>
            ))}
          </select>
        )}

        <div className="ui-page-controls">
          <button
            type="button"
            className="ui-page-btn"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={15} />
            {isMobile && <span style={{ marginLeft: 3 }}>Prev</span>}
          </button>

          {isMobile ? (
            <span style={{ fontSize: 13, fontWeight: 500, padding: '0 8px' }}>
              {page} / {safeTotal}
            </span>
          ) : (
            getPageNumbers(page, safeTotal).map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`e-${idx}`} style={{ padding: '0 6px', color: 'rgba(18,23,24,0.4)' }}>
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`ui-page-btn ${item === page ? 'active' : ''}`}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </button>
              )
            )
          )}

          <button
            type="button"
            className="ui-page-btn"
            disabled={page >= safeTotal}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            {isMobile && <span style={{ marginRight: 3 }}>Next</span>}
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
