import type { ReactNode } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }: SearchInputProps) {
  return (
    <div className="ui-search-wrap">
      <Search size={15} className="ui-search-icon" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="ui-search-input"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="ui-search-clear"
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="ui-filter-bar">{children}</div>;
}

export interface StatCardItem {
  key: string;
  label: string;
  value: string | number;
  sub?: string;
  active?: boolean;
  onClick?: () => void;
}

export function StatCards({ items }: { items: StatCardItem[] }) {
  return (
    <div className="ui-stats-grid">
      {items.map((item) => (
        <div
          key={item.key}
          role={item.onClick ? 'button' : undefined}
          tabIndex={item.onClick ? 0 : undefined}
          onClick={item.onClick}
          onKeyDown={(e) => {
            if (item.onClick && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              item.onClick();
            }
          }}
          className={`ui-stat-card ${item.onClick ? 'ui-stat-clickable' : ''} ${item.active ? 'ui-stat-active' : ''}`}
        >
          <div className="ui-stat-label">{item.label}</div>
          <div className="ui-stat-value">{item.value}</div>
          {item.sub && <div className="ui-stat-sub">{item.sub}</div>}
        </div>
      ))}
    </div>
  );
}
