namespace Application.Calculators
{
    public sealed record RosterSegment(int EmployeeId, int ShiftId, DateTime StartDate, DateTime EndDate);

    /// <summary>
    /// Generates shift rotation blocks where shiftIndex = ((days / 7) / rotationWeeks) % shiftIds.Count.
    /// </summary>
    public static class RosterScheduleGenerator
    {
        public static IReadOnlyList<RosterSegment> Generate(
            IReadOnlyList<int> employeeIds,
            IReadOnlyList<int> shiftIds,
            DateTime startDate,
            DateTime endDate,
            int rotationWeeks)
        {
            if (employeeIds.Count == 0 || shiftIds.Count == 0 || endDate.Date < startDate.Date || rotationWeeks < 1)
                return Array.Empty<RosterSegment>();

            var start = startDate.Date;
            var end = endDate.Date;
            int blockDays = rotationWeeks * 7;

            var blocks = new List<(int ShiftId, DateTime Start, DateTime End)>();
            for (var cursor = start; cursor <= end; cursor = cursor.AddDays(blockDays))
            {
                int days = (cursor - start).Days;
                int weekIndex = days / 7;
                int shiftIndex = (weekIndex / rotationWeeks) % shiftIds.Count;
                var blockEnd = cursor.AddDays(blockDays - 1);
                if (blockEnd > end) blockEnd = end;
                blocks.Add((shiftIds[shiftIndex], cursor, blockEnd));
            }

            var result = new List<RosterSegment>(employeeIds.Count * blocks.Count);
            foreach (var empId in employeeIds.Distinct())
            {
                foreach (var b in blocks)
                {
                    result.Add(new RosterSegment(empId, b.ShiftId, b.Start, b.End));
                }
            }

            return result;
        }
    }
}
