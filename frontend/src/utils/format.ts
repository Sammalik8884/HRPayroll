export function fmtMoney(val: number | null | undefined): string {
  const num = Number(val ?? 0);
  return `PKR ${Math.round(num).toLocaleString('en-US')}`;
}

export function fmtMoneyExact(val: number | null | undefined): string {
  const num = Number(val ?? 0);
  return `PKR ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtDate(val: string | Date | null | undefined): string {
  if (!val) return '—';
  const d = typeof val === 'string' ? new Date(val) : val;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateInput(val: string | Date | null | undefined): string {
  if (!val) return '';
  if (typeof val === 'string') return val.slice(0, 10);
  return val.toISOString().slice(0, 10);
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function monthName(month: number, year?: number): string {
  const name = MONTHS[(month - 1 + 12) % 12] ?? String(month);
  return year ? `${name} ${year}` : name;
}

export function apiError(err: unknown, fallback = 'Operation failed'): string {
  const e = err as {
    response?: {
      data?: {
        message?: string;
        errors?: string[];
      };
    };
    message?: string;
  };
  const errors = e?.response?.data?.errors;
  if (Array.isArray(errors) && errors.length > 0) {
    return errors.join('; ');
  }
  return e?.response?.data?.message || e?.message || fallback;
}
