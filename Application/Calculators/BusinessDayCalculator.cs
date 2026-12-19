namespace Application.Calculators
{
    /// <summary>
    /// Counts working days between dates excluding configured weekend days and public holidays.
    /// </summary>
    public static class BusinessDayCalculator
    {
        public static IReadOnlySet<DayOfWeek> ParseWeekends(string? csv)
        {
            var result = new HashSet<DayOfWeek>();
            if (!string.IsNullOrWhiteSpace(csv))
            {
                foreach (var part in csv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
                {
                    if (Enum.TryParse<DayOfWeek>(part, ignoreCase: true, out var day))
                    {
                        result.Add(day);
                    }
                }
            }

            if (result.Count == 0)
            {
                result.Add(DayOfWeek.Saturday);
                result.Add(DayOfWeek.Sunday);
            }

            return result;
        }

        public static decimal CountBusinessDays(
            DateTime startDate,
            DateTime endDate,
            bool isHalfDay,
            IReadOnlySet<DayOfWeek> weekends,
            IReadOnlySet<DateTime> holidays)
        {
            var start = startDate.Date;
            var end = endDate.Date;

            if (end < start)
                return 0m;

            if (isHalfDay)
            {
                if (start != end)
                    return 0m;

                return IsWorkingDay(start, weekends, holidays) ? 0.5m : 0m;
            }

            decimal total = 0m;
            for (var day = start; day <= end; day = day.AddDays(1))
            {
                if (IsWorkingDay(day, weekends, holidays))
                    total += 1m;
            }

            return total;
        }

        public static bool IsWorkingDay(
            DateTime date,
            IReadOnlySet<DayOfWeek> weekends,
            IReadOnlySet<DateTime> holidays)
        {
            var normalized = date.Date;
            return !weekends.Contains(normalized.DayOfWeek) && !holidays.Contains(normalized);
        }
    }
}
