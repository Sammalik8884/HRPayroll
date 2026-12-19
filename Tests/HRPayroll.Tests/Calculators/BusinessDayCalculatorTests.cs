using Application.Calculators;

namespace HRPayroll.Tests.Calculators
{
    public class BusinessDayCalculatorTests
    {
        private static readonly IReadOnlySet<DayOfWeek> SatSun = new HashSet<DayOfWeek>
        {
            DayOfWeek.Saturday,
            DayOfWeek.Sunday
        };

        [Fact]
        public void FullWeekMonToFri_ReturnsFiveDays()
        {
            var mon = new DateTime(2026, 3, 2); // Monday
            var fri = new DateTime(2026, 3, 6); // Friday
            var days = BusinessDayCalculator.CountBusinessDays(mon, fri, false, SatSun, new HashSet<DateTime>());

            Assert.Equal(5m, days);
        }

        [Fact]
        public void SpanningWeekendAndPublicHoliday_ExcludesNonWorkingDays()
        {
            var fri = new DateTime(2026, 3, 20); // Friday
            var tue = new DateTime(2026, 3, 24); // Tuesday
            var holidays = new HashSet<DateTime> { new DateTime(2026, 3, 23) }; // Pakistan Day Monday

            // Fri (work), Sat (off), Sun (off), Mon (holiday), Tue (work) => 2 days
            var days = BusinessDayCalculator.CountBusinessDays(fri, tue, false, SatSun, holidays);

            Assert.Equal(2m, days);
        }

        [Fact]
        public void HalfDayOnWorkingDay_ReturnsPointFive()
        {
            var wed = new DateTime(2026, 3, 4);
            var days = BusinessDayCalculator.CountBusinessDays(wed, wed, true, SatSun, new HashSet<DateTime>());

            Assert.Equal(0.5m, days);
        }

        [Fact]
        public void HalfDayOnWeekend_ReturnsZero()
        {
            var sat = new DateTime(2026, 3, 7);
            var days = BusinessDayCalculator.CountBusinessDays(sat, sat, true, SatSun, new HashSet<DateTime>());

            Assert.Equal(0m, days);
        }

        [Fact]
        public void ParseWeekends_CustomSundayOnly()
        {
            var set = BusinessDayCalculator.ParseWeekends("Sunday");
            Assert.Single(set);
            Assert.Contains(DayOfWeek.Sunday, set);
        }
    }
}
