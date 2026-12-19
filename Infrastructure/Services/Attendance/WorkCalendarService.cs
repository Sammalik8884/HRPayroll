using Application.Calculators;
using Application.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Attendance
{
    public class WorkCalendarService : IWorkCalendarService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;

        public WorkCalendarService(HRPayrollDbContext db, ISettingsService settings)
        {
            _db = db;
            _settings = settings;
        }

        public async Task<(IReadOnlySet<DayOfWeek> Weekends, Dictionary<DateTime, string> Holidays)> GetCalendarAsync(
            DateTime fromDate,
            DateTime toDate,
            CancellationToken ct = default)
        {
            var start = fromDate.Date;
            var end = toDate.Date;
            if (end < start) (start, end) = (end, start);

            var weekendSetting = await _settings.GetAsync("Attendance.WeekendDays", ct);
            var weekends = BusinessDayCalculator.ParseWeekends(weekendSetting);

            var rawHolidays = await _db.PublicHolidays
                .AsNoTracking()
                .Where(h => h.IsRecurringYearly || (h.Date >= start && h.Date <= end))
                .ToListAsync(ct);

            var holidays = new Dictionary<DateTime, string>();
            foreach (var h in rawHolidays)
            {
                if (!h.IsRecurringYearly)
                {
                    var d = h.Date.Date;
                    if (d >= start && d <= end)
                        holidays[d] = h.Name;
                }
                else
                {
                    for (int year = start.Year; year <= end.Year; year++)
                    {
                        int day = Math.Min(h.Date.Day, DateTime.DaysInMonth(year, h.Date.Month));
                        var d = new DateTime(year, h.Date.Month, day);
                        if (d >= start && d <= end)
                            holidays[d] = h.Name;
                    }
                }
            }

            return (weekends, holidays);
        }
    }
}
