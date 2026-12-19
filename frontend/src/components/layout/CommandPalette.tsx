import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Badge, Modal } from '@/components/ui';
import { navItems } from './navItems';
import { useDebounce } from '@/hooks/useDebounce';
import { useAuthStore } from '@/store/authStore';
import { searchApi, type SearchResultDto } from '@/services/searchApi';

interface PaletteItem {
  key: string;
  group: string;
  title: string;
  subtitle: string;
  link: string;
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const permissions = useAuthStore((s) => s.permissions);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const debounced = useDebounce(query, 250);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasPerm = (perm?: string) =>
    !perm || permissions.includes('*') || permissions.includes(perm);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const searchQ = useQuery({
    queryKey: ['global-search', debounced],
    queryFn: () => searchApi.search(debounced).then((r) => r.data ?? []),
    enabled: open && debounced.trim().length >= 2,
  });

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const pages: PaletteItem[] = navItems
      .filter((n) => !n.divider && n.to && hasPerm(n.perm))
      .filter((n) => !q || n.label.toLowerCase().includes(q) || n.to!.toLowerCase().includes(q))
      .slice(0, 6)
      .map((n) => ({
        key: `page:${n.to}`,
        group: 'Pages',
        title: n.label,
        subtitle: n.to!,
        link: n.to!,
      }));

    const remote: PaletteItem[] = (searchQ.data ?? []).map((r: SearchResultDto) => ({
      key: `${r.type}:${r.id}:${r.link}`,
      group: r.type,
      title: r.title,
      subtitle: r.subtitle,
      link: r.link,
    }));

    return [...remote, ...pages];
  }, [query, searchQ.data, permissions]);

  useEffect(() => {
    setActiveIdx(0);
  }, [items.length]);

  const go = (item?: PaletteItem) => {
    if (!item) return;
    onOpenChange(false);
    navigate(item.link);
  };

  return (
    <Modal open={open} onClose={() => onOpenChange(false)} size="md" title="Quick Search">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="ui-search-wrap" style={{ width: '100%' }}>
          <Search size={15} className="ui-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="ui-search-input"
            placeholder="Search employees, departments, payroll runs, or pages…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && items[activeIdx]) {
                e.preventDefault();
                go(items[activeIdx]);
              }
            }}
          />
        </div>

        <div style={{ maxHeight: 340, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {items.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'rgba(18,23,24,0.5)' }}>
              No matching pages or records found.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.key}
                type="button"
                onClick={() => go(item)}
                onMouseEnter={() => setActiveIdx(idx)}
                style={{
                  border: 'none',
                  background: idx === activeIdx ? 'var(--color-honey)' : 'transparent',
                  borderRadius: 'var(--radius-lg)',
                  padding: '9px 12px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--color-ink)' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.6)' }}>{item.subtitle}</div>
                </div>
                <Badge variant="neutral">{item.group}</Badge>
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
