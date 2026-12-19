import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore } from '@/store/toastStore';

export function Toaster() {
  const { items, dismiss } = useToastStore();
  if (items.length === 0) return null;

  return (
    <div className="ui-toaster" role="status" aria-live="polite">
      {items.map((t) => {
        const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
        const cls = t.type === 'success' ? 'ui-toast ui-toast-success' : t.type === 'error' ? 'ui-toast ui-toast-error' : 'ui-toast';
        return (
          <div key={t.id} className={cls}>
            <Icon size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ flex: 1, lineHeight: 1.4 }}>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', opacity: 0.75, padding: 0, display: 'flex' }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
