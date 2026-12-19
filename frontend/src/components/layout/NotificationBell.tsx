import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { notificationApi, type NotificationDto } from '@/services/notificationApi';
import { fmtDate } from '@/utils/format';

export function NotificationBell() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const countQ = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: () => notificationApi.getUnreadCount().then((r) => r.data ?? 0),
    refetchInterval: 60_000,
  });

  const latestQ = useQuery({
    queryKey: ['notifications-latest'],
    queryFn: () => notificationApi.getPaged({ page: 1, pageSize: 10 }).then((r) => r.data?.items ?? []),
    enabled: open,
  });

  const readMut = useMutation({
    mutationFn: (id: number) => notificationApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      qc.invalidateQueries({ queryKey: ['notifications-latest'] });
      qc.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  const readAllMut = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      qc.invalidateQueries({ queryKey: ['notifications-latest'] });
      qc.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  const count = countQ.data ?? 0;

  const handleItemClick = (n: NotificationDto) => {
    if (!n.isRead) readMut.mutate(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="ui-icon-btn"
        aria-label="Notifications"
        style={{ position: 'relative' }}
      >
        <Bell size={16} />
        {count > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              minWidth: 17,
              height: 17,
              padding: '0 4px',
              borderRadius: 999,
              background: '#dc2626',
              color: '#fff',
              fontSize: 10,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          className="card"
          style={
            isMobile
              ? {
                  position: 'fixed',
                  left: 8,
                  right: 8,
                  top: 60,
                  zIndex: 70,
                  padding: 12,
                  boxShadow: '0 14px 36px rgba(18,23,24,0.18)',
                }
              : {
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 8px)',
                  width: 340,
                  zIndex: 70,
                  padding: 12,
                  boxShadow: '0 14px 36px rgba(18,23,24,0.18)',
                }
          }
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: 8,
              borderBottom: '1px solid rgba(18,23,24,0.08)',
              marginBottom: 8,
            }}
          >
            <strong style={{ fontSize: 13 }}>Notifications</strong>
            {count > 0 && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => readAllMut.mutate()}
                style={{ padding: '4px 8px', fontSize: 11 }}
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>

          <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {latestQ.isLoading ? (
              <div style={{ fontSize: 12, padding: 12, textAlign: 'center', color: 'rgba(18,23,24,0.5)' }}>
                Loading…
              </div>
            ) : (latestQ.data ?? []).length === 0 ? (
              <div style={{ fontSize: 12, padding: 16, textAlign: 'center', color: 'rgba(18,23,24,0.5)' }}>
                No notifications yet.
              </div>
            ) : (
              (latestQ.data ?? []).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleItemClick(n)}
                  style={{
                    textAlign: 'left',
                    border: 'none',
                    background: n.isRead ? 'transparent' : 'var(--color-linen)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '8px 10px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, fontSize: 12 }}>
                    <strong style={{ color: 'var(--color-ink)' }}>{n.title}</strong>
                    <span style={{ color: 'rgba(18,23,24,0.45)', fontSize: 11 }}>{fmtDate(n.createdAt)}</span>
                  </div>
                  <span style={{ fontSize: 12, color: 'rgba(18,23,24,0.68)' }}>{n.message}</span>
                </button>
              ))
            )}
          </div>

          <div style={{ borderTop: '1px solid rgba(18,23,24,0.08)', paddingTop: 8, marginTop: 8, textAlign: 'center' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
              style={{ padding: '6px 12px', fontSize: 12, width: '100%', justifyContent: 'center' }}
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
