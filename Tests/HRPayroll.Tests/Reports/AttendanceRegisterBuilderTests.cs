using Application.Reports;
using Domain.Enums;

namespace HRPayroll.Tests.Reports
{
    public class AttendanceRegisterBuilderTests
    {
        [Fact]
        public void Build_November2026_Has30DayColumnsPlusFixedAndTotals()
        {
            var table = AttendanceRegisterBuilder.Build(
                2026,
                11,
                new[] { (1, "EMP-001", "Alice Khan", "Engineering") },
                Array.Empty<(int, DateTime, AttendanceStatus)>());

            Assert.Equal(37, table.Columns.Count);
            Assert.Equal("01", table.Columns[3].Header);
            Assert.Equal("30", table.Columns[32].Header);
            Assert.Equal("P", table.Columns[33].Header);
            Assert.Equal("LV", table.Columns[36].Header);
        }

        [Fact]
        public void Build_MapsAllStatusCodesAndDashForMissing()
        {
            var rows = new[]
            {
                (1, new DateTime(2026, 11, 1), AttendanceStatus.Present),
                (1, new DateTime(2026, 11, 2), AttendanceStatus.Absent),
                (1, new DateTime(2026, 11, 3), AttendanceStatus.Late),
                (1, new DateTime(2026, 11, 4), AttendanceStatus.HalfDay),
                (1, new DateTime(2026, 11, 5), AttendanceStatus.Leave),
                (1, new DateTime(2026, 11, 6), AttendanceStatus.Holiday),
                (1, new DateTime(2026, 11, 7), AttendanceStatus.WeekOff)
            };

            var table = AttendanceRegisterBuilder.Build(
                2026,
                11,
                new[] { (1, "EMP-001", "Alice Khan", "Engineering") },
                rows);

            var row = table.Rows[0];
            Assert.Equal("P", row[3]);
            Assert.Equal("A", row[4]);
            Assert.Equal("L", row[5]);
            Assert.Equal("HD", row[6]);
            Assert.Equal("LV", row[7]);
            Assert.Equal("H", row[8]);
            Assert.Equal("WO", row[9]);
            Assert.Equal("-", row[10]);
        }

        [Fact]
        public void Build_CountsEmployeeAndGrandTotalsAccurately()
        {
            var rows = new[]
            {
                (1, new DateTime(2026, 11, 1), AttendanceStatus.Present),
                (1, new DateTime(2026, 11, 2), AttendanceStatus.Absent),
                (1, new DateTime(2026, 11, 3), AttendanceStatus.Late),
                (2, new DateTime(2026, 11, 1), AttendanceStatus.Present),
                (2, new DateTime(2026, 11, 2), AttendanceStatus.Leave)
            };

            var table = AttendanceRegisterBuilder.Build(
                2026,
                11,
                new[]
                {
                    (1, "EMP-001", "Alice", "Eng"),
                    (2, "EMP-002", "Bilal", "Fin")
                },
                rows);

            Assert.Equal(1, table.Rows[0][33]); // P
            Assert.Equal(1, table.Rows[0][34]); // A
            Assert.Equal(1, table.Rows[0][35]); // L
            Assert.Equal(0, table.Rows[0][36]); // LV

            Assert.NotNull(table.Totals);
            Assert.Equal(2, table.Totals![33]);
            Assert.Equal(1, table.Totals![34]);
            Assert.Equal(1, table.Totals![35]);
            Assert.Equal(1, table.Totals![36]);
        }

        [Fact]
        public void Build_LeapYearFebruary_Has29DayColumns()
        {
            var table = AttendanceRegisterBuilder.Build(
                2024,
                2,
                Array.Empty<(int, string, string, string)>(),
                Array.Empty<(int, DateTime, AttendanceStatus)>());

            Assert.Equal(36, table.Columns.Count); // 3 + 29 + 4
            Assert.Equal("29", table.Columns[31].Header);
        }
    }
}
