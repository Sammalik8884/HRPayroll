import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Badge, ErrorState, Skeleton, type BadgeVariant } from '@/components/ui';
import {
  attendanceApi,
  fmtTimeShort,
  type AttendanceCalendarDayDto,
  type AttendanceStatus,
} from '@/services/attendanceApi';
import { apiError, monthName } from '@/utils/format';

export function attendanceBadgeVariant(status?: AttendanceStatus | null): BadgeVariant {
  switch (status) {
    case 'Present':
      return 'success';
    case 'Late':
    case 'HalfDay':
      return 'warning';
    case 'Absent':
      return 'error';
    case 'Leave':
    case 'Holiday':
      return 'info';
    default:
      return 'neutral';
  }
}

function cellColors(day: AttendanceCalendarDayDto): { bg: string; border: string } {
  switch (day.status) {
    case 'Present':
      return { bg: '#ecfdf5', border: '#a7f3d0' };
    case 'Late':
    case 'HalfDay':
      return { bg: '#fffbeb', border: '#fde68a' };
    case 'Absent':
      return { bg: '#fef2f2', border: '#fecaca' };
    case 'Leave':
      return { bg: '#eff6ff', border: '#bfdbfe' };
    case 'Holiday':
      return { bg: '#f0f9ff', border: '#bae6fd' };
    case 'WeekOff':
      return { bg: 'var(--color-linen)', border: 'rgba(18,23,24,0.1)' };
    default:
      if (day.isHoliday) return { bg: '#f0f9ff', border: '#bae6fd' };
      if (day.isWeekend) return { bg: 'var(--color-linen)', border: 'rgba(18,23,24,0.08)' };
      return { bg: 'var(--color-paper)', border: 'rgba(18,23,24,0.1)' };
  }
}

interface AttendanceCalendarViewProps {
  employeeId?: number;
  selfService?: boolean;
  year: number;
  month: number;
  onMonthChange: (year: number, month: number) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function AttendanceCalendarView({
  employeeId,
  selfService = false,
  year,
  month,
  onMonthChange,
}: AttendanceCalendarViewProps) {
  const q = useQuery({
    queryKey: selfService
      ? ['my-attendance-calendar', year, month]
      : ['attendance-calendar', employeeId, year, month],
    queryFn: () =>
      selfService
        ? attendanceApi.getMyCalendar(year, month).then((r) => r.data ?? [])
        : attendanceApi.getCalendar(employeeId!, year, month).then((r) => r.data ?? []),
    enabled: selfService ? true : Boolean(employeeId && employeeId > 0),
  });

  const stepMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    onMonthChange(d.getFullYear(), d.getMonth() + 1);
  };

  // Monday-first leading offset (0 = Mon .. 6 = Sun)
  const firstDow = new Date(year, month - 1, 1).getDay();
  const leadingBlanks = (firstDow + 6) % 7;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => stepMonth(-1)}
            style={{ padding: '6px 10px' }}
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: 16, fontWeight: 600, minWidth: 150, textAlign: 'center' }}>
            {monthName(month, year)}
          </span>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => stepMonth(1)}
            style={{ padding: '6px 10px' }}
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Badge variant="success">Present</Badge>
          <Badge variant="warning">Late / Half</Badge>
          <Badge variant="error">Absent</Badge>
          <Badge variant="info">Leave / Holiday</Badge>
          <Badge variant="neutral">Week Off</Badge>
        </div>
      </div>

      {q.isLoading ? (
        <Skeleton height={240} />
      ) : q.isError ? (
        <ErrorState message={apiError(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <div className="card" style={{ padding: 14 }}>
          <div className="ui-cal-weekdays">
            {WEEKDAYS.map((w) => (
              <div key={w} className="ui-cal-weekday">
                {w}
              </div>
            ))}
          </div>

          <div className="ui-cal-grid">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="ui-cal-spacer" />
            ))}

            {(q.data ?? []).map((day) => {
              const dObj = new Date(day.date);
              const dayNum = dObj.getDate();
              const colors = cellColors(day);
              const label =
                day.status ??
                (day.isHoliday ? 'Holiday' : day.isWeekend ? 'WeekOff' : 'Unmarked');

              return (
                <div
                  key={day.date}
                  className="ui-cal-cell"
                  style={{ background: colors.bg, borderColor: colors.border }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: 13 }}>
                      {dayNum}{' '}
                      <span style={{ fontWeight: 400, color: 'rgba(18,23,24,0.55)', fontSize: 11 }}>
                        {day.dayName.slice(0, 3)}
                      </span>
                    </span>
                    <Badge
                      variant={attendanceBadgeVariant(
                        day.status ??
                          (day.isHoliday ? 'Holiday' : day.isWeekend ? 'WeekOff' : undefined)
                      )}
                    >
                      {label}
                    </Badge>
                  </div>

                  <div style={{ fontSize: 11, color: 'rgba(18,23,24,0.65)', lineHeight: 1.4 }}>
                    {day.holidayName && (
                      <div style={{ fontWeight: 500, color: '#0369a1' }}>{day.holidayName}</div>
                    )}
                    {(day.timeIn || day.timeOut) && (
                      <div>
                        {fmtTimeShort(day.timeIn)} – {fmtTimeShort(day.timeOut)}
                      </div>
                    )}
                    {day.workHours !== null && day.workHours !== undefined && day.workHours > 0 && (
                      <div>
                        {day.workHours}h{day.otHours ? ` (+${day.otHours} OT)` : ''}
                      </div>
                    )}
                    {day.lateMinutes > 0 && (
                      <div style={{ color: '#b45309' }}>Late: {day.lateMinutes}m</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
