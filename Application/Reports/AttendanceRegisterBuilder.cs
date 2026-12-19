using System.Globalization;
using Domain.Enums;

namespace Application.Reports
{
    public static class AttendanceRegisterBuilder
    {
        public static ReportTable Build(
            int year,
            int month,
            IEnumerable<(int EmpId, string Code, string Name, string Dept)> employees,
            IEnumerable<(int EmpId, DateTime Date, AttendanceStatus Status)> rows)
        {
            int daysInMonth = DateTime.DaysInMonth(year, month);
            var columns = new List<ReportColumn>
            {
                new("code", "Code", ReportColumnKind.Text),
                new("name", "Employee", ReportColumnKind.Text),
                new("dept", "Department", ReportColumnKind.Text)
            };

            for (int d = 1; d <= daysInMonth; d++)
            {
                var col = d.ToString("00", CultureInfo.InvariantCulture);
                columns.Add(new ReportColumn($"d{col}", col, ReportColumnKind.Text));
            }

            columns.Add(new ReportColumn("present", "P", ReportColumnKind.Number));
            columns.Add(new ReportColumn("absent", "A", ReportColumnKind.Number));
            columns.Add(new ReportColumn("late", "L", ReportColumnKind.Number));
            columns.Add(new ReportColumn("leave", "LV", ReportColumnKind.Number));

            var lookup = rows
                .GroupBy(r => (r.EmpId, r.Date.Day))
                .ToDictionary(g => g.Key, g => g.Last().Status);

            var dataRows = new List<object?[]>();
            int totalP = 0, totalA = 0, totalL = 0, totalLV = 0;

            foreach (var emp in employees.OrderBy(e => e.Code, StringComparer.OrdinalIgnoreCase))
            {
                var row = new object?[columns.Count];
                row[0] = emp.Code;
                row[1] = emp.Name;
                row[2] = emp.Dept;

                int p = 0, a = 0, l = 0, lv = 0;
                for (int d = 1; d <= daysInMonth; d++)
                {
                    if (lookup.TryGetValue((emp.EmpId, d), out var status))
                    {
                        row[2 + d] = ToShortCode(status);
                        switch (status)
                        {
                            case AttendanceStatus.Present: p++; break;
                            case AttendanceStatus.Absent: a++; break;
                            case AttendanceStatus.Late: l++; break;
                            case AttendanceStatus.Leave: lv++; break;
                        }
                    }
                    else
                    {
                        row[2 + d] = "-";
                    }
                }

                row[3 + daysInMonth] = p;
                row[4 + daysInMonth] = a;
                row[5 + daysInMonth] = l;
                row[6 + daysInMonth] = lv;

                totalP += p;
                totalA += a;
                totalL += l;
                totalLV += lv;
                dataRows.Add(row);
            }

            var totals = new object?[columns.Count];
            totals[0] = "TOTAL";
            totals[1] = $"{dataRows.Count} employees";
            totals[3 + daysInMonth] = totalP;
            totals[4 + daysInMonth] = totalA;
            totals[5 + daysInMonth] = totalL;
            totals[6 + daysInMonth] = totalLV;

            var periodName = new DateTime(year, month, 1).ToString("MMMM yyyy", CultureInfo.InvariantCulture);

            return new ReportTable
            {
                Key = "attendance-register",
                Title = "Monthly Attendance Register",
                Subtitle = periodName,
                Columns = columns,
                Rows = dataRows,
                Totals = totals,
                GeneratedAtUtc = DateTime.UtcNow
            };
        }

        public static string ToShortCode(AttendanceStatus status) => status switch
        {
            AttendanceStatus.Present => "P",
            AttendanceStatus.Absent => "A",
            AttendanceStatus.Late => "L",
            AttendanceStatus.HalfDay => "HD",
            AttendanceStatus.Leave => "LV",
            AttendanceStatus.Holiday => "H",
            AttendanceStatus.WeekOff => "WO",
            _ => "-"
        };
    }
}
