using Domain.Enums;

namespace Application.Calculators
{
    public sealed record ShiftRule(
        TimeOnly StartTime,
        TimeOnly EndTime,
        int GraceMinutes,
        int LateAfterMinutes,
        int HalfDayMinutes,
        decimal StandardHours);

    public sealed record AttendanceComputationResult(
        AttendanceStatus Status,
        int LateMinutes,
        decimal WorkHours,
        decimal OverTimeHours);

    /// <summary>
    /// Pure attendance punch evaluator supporting standard and overnight shifts.
    /// </summary>
    public static class AttendanceCalculator
    {
        public static AttendanceComputationResult Calculate(
            TimeOnly? timeIn,
            TimeOnly? timeOut,
            ShiftRule shift,
            bool isHoliday,
            bool isWeekOff)
        {
            if (timeIn is null && timeOut is null)
            {
                if (isHoliday)
                    return new AttendanceComputationResult(AttendanceStatus.Holiday, 0, 0m, 0m);
                if (isWeekOff)
                    return new AttendanceComputationResult(AttendanceStatus.WeekOff, 0, 0m, 0m);
                return new AttendanceComputationResult(AttendanceStatus.Absent, 0, 0m, 0m);
            }

            if (timeIn is null)
            {
                // TimeOut logged without TimeIn: treat as half-day manual punch or holiday/weekoff if applicable.
                if (isHoliday)
                    return new AttendanceComputationResult(AttendanceStatus.Holiday, 0, 0m, 0m);
                if (isWeekOff)
                    return new AttendanceComputationResult(AttendanceStatus.WeekOff, 0, 0m, 0m);
                return new AttendanceComputationResult(AttendanceStatus.HalfDay, 0, 0m, 0m);
            }

            int startMin = ToMinutes(shift.StartTime);
            int endMin = ToMinutes(shift.EndTime);
            bool isOvernight = endMin <= startMin;

            int inMin = ToMinutes(timeIn.Value);
            // If overnight shift (e.g. 22:00-06:00) and punch is past midnight (e.g. 00:15), shift timeline +24h.
            if (isOvernight && (startMin - inMin) > 12 * 60)
            {
                inMin += 24 * 60;
            }

            int delayMinutes = Math.Max(0, inMin - startMin);
            int effectiveGrace = Math.Max(0, shift.GraceMinutes);
            int lateThreshold = shift.LateAfterMinutes > 0
                ? Math.Max(shift.LateAfterMinutes, effectiveGrace)
                : effectiveGrace;

            int lateMinutes = (isHoliday || isWeekOff)
                ? 0
                : (delayMinutes > effectiveGrace ? delayMinutes : 0);

            decimal workHours = 0m;
            decimal otHours = 0m;

            if (timeOut is not null)
            {
                int outMin = ToMinutes(timeOut.Value);
                if (outMin < inMin)
                {
                    outMin += 24 * 60;
                }

                workHours = Math.Round((outMin - inMin) / 60m, 2, MidpointRounding.AwayFromZero);

                if (isHoliday || isWeekOff)
                {
                    otHours = workHours;
                }
                else if (shift.StandardHours > 0m && workHours > shift.StandardHours)
                {
                    otHours = Math.Round(workHours - shift.StandardHours, 2, MidpointRounding.AwayFromZero);
                }
            }

            if (isHoliday)
                return new AttendanceComputationResult(AttendanceStatus.Holiday, 0, workHours, otHours);
            if (isWeekOff)
                return new AttendanceComputationResult(AttendanceStatus.WeekOff, 0, workHours, otHours);

            AttendanceStatus status;
            if (shift.HalfDayMinutes > 0 && delayMinutes >= shift.HalfDayMinutes)
            {
                status = AttendanceStatus.HalfDay;
            }
            else if (timeOut is not null && shift.StandardHours > 0m && workHours <= shift.StandardHours / 2m)
            {
                status = AttendanceStatus.HalfDay;
            }
            else if (delayMinutes > lateThreshold)
            {
                status = AttendanceStatus.Late;
            }
            else
            {
                status = AttendanceStatus.Present;
            }

            return new AttendanceComputationResult(status, lateMinutes, workHours, otHours);
        }

        private static int ToMinutes(TimeOnly time) => time.Hour * 60 + time.Minute;
    }
}
