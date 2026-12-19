import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCheck, ExternalLink, Trash2 } from 'lucide-react';
import {
  PageHeader, FilterBar, DataTable, Pagination, Badge, ConfirmDialog, ErrorState, Spinner,
  type Column,
} from '@/components/ui';
import { notificationApi, type NotificationDto } from '@/services/notificationApi';
import { toast } from '@/store/toastStore';
import { apiError, fmtDate } from '@/utils/format';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [delTarget, setDelTarget] = useState<NotificationDto | null>(null);

  const listQ = useQuery({
    queryKey: ['notifications-list', page, pageSize, unreadOnly],
    queryFn: () =>
      notificationApi.getPaged({ page, pageSize, unreadOnly }).then((r) => r.data!),
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['notifications-list'] });
    qc.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    qc.invalidateQueries({ queryKey: ['notifications-latest'] });
  };

  const markReadMut = useMutation({
    mutationFn: (id: number) => notificationApi.markRead(id),
    onSuccess: invalidateAll,
    onError: (e) => toast.error(apiError(e)),
  });

  const markAllMut = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      toast.success('All notifications marked as read');
      invalidateAll();
    },
    onError: (e) => toast.error(apiError(e)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => notificationApi.remove(id),
    onSuccess: () => {
      toast.success('Notification deleted');
      setDelTarget(null);
      invalidateAll();
    },
    onError: (e) => toast.error(apiError(e)),
  });

  const openLink = (n: NotificationDto) => {
    if (!n.link) return;
    if (!n.isRead) markReadMut.mutate(n.id);
    navigate(n.link);
  };

  const columns: Column<NotificationDto>[] = [
    {
      key: 'title',
      header: 'Notification',
      render: (n) => (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <span
            title={n.isRead ? 'Read' : 'Unread'}
            style={{
              width: 9,
              height: 9,
              marginTop: 6,
              borderRadius: 999,
              flexShrink: 0,
              background: n.isRead ? 'transparent' : 'var(--color-honey)',
              border: n.isRead ? '1px solid rgba(18,23,24,0.2)' : '1px solid var(--color-ink)',
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: n.isRead ? 500 : 700, fontSize: 14 }}>{n.title}</div>
            <div style={{ fontSize: 13, color: 'rgba(18,23,24,0.68)', marginTop: 2 }}>{n.message}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      hideBelow: 'md',
      render: (n) => <Badge variant={n.isRead ? 'neutral' : 'info'}>{n.type}</Badge>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (n) => <span style={{ fontSize: 13 }}>{fmtDate(n.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (n) => (
        <div className="ui-actions-row">
          {n.link && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => openLink(n)}
              style={{ padding: '5px 10px', fontSize: 12 }}
            >
              <ExternalLink size={13} /> Open
            </button>
          )}
          {!n.isRead && (
            <button
              type="button"
              className="btn-ghost"
              disabled={markReadMut.isPending}
              onClick={() => markReadMut.mutate(n.id)}
              style={{ padding: '5px 10px', fontSize: 12 }}
            >
              <Check size={13} /> Mark Read
            </button>
          )}
          <button
            type="button"
            className="ui-icon-btn ui-icon-btn-danger"
            aria-label="Delete notification"
            onClick={() => setDelTarget(n)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const paged = listQ.data;
  const rows = paged?.items ?? [];

  return (
    <div className="ui-page">
      <PageHeader
        title="Notifications"
        subtitle={paged ? `${paged.totalCount} total notifications` : 'Updates and alerts'}
        actions={
          <button
            type="button"
            className="btn-ghost"
            onClick={() => markAllMut.mutate()}
            disabled={markAllMut.isPending}
            style={{ padding: '9px 14px', fontSize: 13 }}
          >
            {markAllMut.isPending ? <Spinner size={14} /> : <CheckCheck size={15} />}
            Mark all read
          </button>
        }
      />

      <FilterBar>
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 14,
            fontWeight: 500,
            cursor: 'pointer',
            padding: '6px 12px',
            borderRadius: 'var(--radius-lg)',
            background: unreadOnly ? 'var(--color-linen)' : 'transparent',
            border: '1px solid rgba(18,23,24,0.12)',
          }}
        >
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => {
              setUnreadOnly(e.target.checked);
              setPage(1);
            }}
          />
          Unread only
        </label>
      </FilterBar>

      {listQ.isError ? (
        <ErrorState
          message={apiError(listQ.error, 'Failed to load notifications')}
          onRetry={() => listQ.refetch()}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            rowKey={(n) => n.id}
            loading={listQ.isLoading}
            emptyTitle={unreadOnly ? 'No unread notifications' : 'No notifications'}
            emptyDescription={
              unreadOnly ? 'Switch off "Unread only" to see previous alerts.' : 'You are all caught up.'
            }
            mobileCard={(n) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        marginTop: 6,
                        borderRadius: 999,
                        flexShrink: 0,
                        background: n.isRead ? 'transparent' : 'var(--color-honey)',
                        border: n.isRead ? '1px solid rgba(18,23,24,0.2)' : '1px solid var(--color-ink)',
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: n.isRead ? 500 : 700, fontSize: 14 }}>{n.title}</div>
                      <div style={{ fontSize: 12, color: 'rgba(18,23,24,0.65)', marginTop: 2 }}>{n.message}</div>
                    </div>
                  </div>
                  <Badge variant={n.isRead ? 'neutral' : 'info'}>{n.type}</Badge>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 12, color: 'rgba(18,23,24,0.55)' }}>{fmtDate(n.createdAt)}</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {n.link && (
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => openLink(n)}
                        style={{ padding: '5px 10px', fontSize: 12 }}
                      >
                        <ExternalLink size={13} /> Open
                      </button>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => markReadMut.mutate(n.id)}
                        style={{ padding: '5px 10px', fontSize: 12 }}
                      >
                        <Check size={13} /> Read
                      </button>
                    )}
                    <button
                      type="button"
                      className="ui-icon-btn ui-icon-btn-danger"
                      onClick={() => setDelTarget(n)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          />

          {paged && (
            <Pagination
              page={paged.page}
              pageSize={paged.pageSize}
              totalCount={paged.totalCount}
              totalPages={paged.totalPages}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => delTarget && deleteMut.mutate(delTarget.id)}
        title="Delete notification?"
        message="This notification will be removed permanently."
        confirmLabel="Delete"
        busy={deleteMut.isPending}
      />
    </div>
  );
}
