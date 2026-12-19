import type { ReactNode } from 'react';
import { EmptyState } from './Feedback';

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  hideBelow?: 'lg' | 'md';
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  mobileCard?: (row: T) => ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or create a new record.',
  emptyAction,
  mobileCard,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="ui-skeleton" style={{ height: 58 }} />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <>
      {/* Desktop / Tablet >= 768px */}
      <div className="ui-table-card">
        <div className="ui-table-scroll">
          <table className="ui-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={col.hideBelow ? `ui-hide-below-${col.hideBelow}` : undefined}
                    style={{ textAlign: col.align ?? 'left' }}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={col.hideBelow ? `ui-hide-below-${col.hideBelow}` : undefined}
                      style={{ textAlign: col.align ?? 'left' }}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile < 768px */}
      <div className="ui-mobile-cards">
        {data.map((row) =>
          mobileCard ? (
            <div key={rowKey(row)}>{mobileCard(row)}</div>
          ) : (
            <div key={rowKey(row)} className="ui-mobile-card">
              {columns.map((col) => (
                <div key={col.key} className="ui-mobile-card-row">
                  <span className="ui-mobile-card-label">{col.header}</span>
                  <div className="ui-mobile-card-val">{col.render(row)}</div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </>
  );
}
