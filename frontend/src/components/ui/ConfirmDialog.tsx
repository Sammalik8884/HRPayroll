import { AlertTriangle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = true,
  busy = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      icon={<AlertTriangle size={16} style={{ color: danger ? '#dc2626' : '#d97706' }} />}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className="btn-ghost" style={{ padding: '8px 16px', fontSize: 14 }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={danger ? undefined : 'btn-primary'}
            style={
              danger
                ? {
                    background: '#dc2626',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 'var(--radius-buttons)',
                    padding: '9px 18px',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: busy ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    opacity: busy ? 0.7 : 1,
                  }
                : { padding: '9px 18px', fontSize: 14 }
            }
          >
            {busy && <Loader2 size={14} style={{ animation: 'ui-spin 1s linear infinite' }} />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ fontSize: 14, color: 'rgba(18,23,24,0.75)', lineHeight: 1.5 }}>{message}</p>
    </Modal>
  );
}
