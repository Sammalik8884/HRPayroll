using Application.Calculators;
using Domain.Enums;

namespace HRPayroll.Tests.Calculators
{
    public class AttendanceCalculatorTests
    {
        private static readonly ShiftRule StandardShift = new(
            StartTime: new TimeOnly(9, 0),
            EndTime: new TimeOnly(17, 0),
            GraceMinutes: 15,
            LateAfterMinutes: 15,
            HalfDayMinutes: 120,
            StandardHours: 8m);

        private static readonly ShiftRule NightShift = new(
            StartTime: new TimeOnly(22, 0),
            EndTime: new TimeOnly(6, 0),
            GraceMinutes: 15,
            LateAfterMinutes: 15,
            HalfDayMinutes: 120,
            StandardHours: 8m);

        [Fact]
        public void OnTime_ReturnsPresentZeroLateFullHoursZeroOt()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(9, 0),
                new TimeOnly(17, 0),
                StandardShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.Present, result.Status);
            Assert.Equal(0, result.LateMinutes);
            Assert.Equal(8.0m, result.WorkHours);
            Assert.Equal(0m, result.OverTimeHours);
        }

        [Fact]
        public void WithinGracePeriod_ReturnsPresentWithZeroLate()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(9, 10),
                new TimeOnly(17, 10),
                StandardShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.Present, result.Status);
            Assert.Equal(0, result.LateMinutes);
            Assert.Equal(8.0m, result.WorkHours);
            Assert.Equal(0m, result.OverTimeHours);
        }

        [Fact]
        public void LateArrival_ReturnsLateStatusAndLateMinutes()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(9, 30),
                new TimeOnly(17, 30),
                StandardShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.Late, result.Status);
            Assert.Equal(30, result.LateMinutes);
            Assert.Equal(8.0m, result.WorkHours);
            Assert.Equal(0m, result.OverTimeHours);
        }

        [Fact]
        public void VeryLateBeyondHalfDayThreshold_ReturnsHalfDay()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(11, 15),
                new TimeOnly(17, 0),
                StandardShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.HalfDay, result.Status);
            Assert.Equal(135, result.LateMinutes);
            Assert.Equal(5.75m, result.WorkHours);
        }

        [Fact]
        public void EarlyDepartureHalfHoursWorked_ReturnsHalfDay()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(9, 0),
                new TimeOnly(13, 0),
                StandardShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.HalfDay, result.Status);
            Assert.Equal(0, result.LateMinutes);
            Assert.Equal(4.0m, result.WorkHours);
        }

        [Fact]
        public void NoPunchesOnWorkingDay_ReturnsAbsent()
        {
            var result = AttendanceCalculator.Calculate(
                null,
                null,
                StandardShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.Absent, result.Status);
            Assert.Equal(0, result.LateMinutes);
            Assert.Equal(0m, result.WorkHours);
            Assert.Equal(0m, result.OverTimeHours);
        }

        [Fact]
        public void NoPunchesOnPublicHoliday_ReturnsHoliday()
        {
            var result = AttendanceCalculator.Calculate(
                null,
                null,
                StandardShift,
                isHoliday: true,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.Holiday, result.Status);
            Assert.Equal(0, result.LateMinutes);
            Assert.Equal(0m, result.WorkHours);
        }

        [Fact]
        public void WorkedExtraHours_CalculatesOvertime()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(9, 0),
                new TimeOnly(19, 30),
                StandardShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.Present, result.Status);
            Assert.Equal(10.5m, result.WorkHours);
            Assert.Equal(2.5m, result.OverTimeHours);
        }

        [Fact]
        public void OvernightShift_CrossMidnightDurationCalculatedCorrectly()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(22, 0),
                new TimeOnly(6, 30),
                NightShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.Present, result.Status);
            Assert.Equal(0, result.LateMinutes);
            Assert.Equal(8.5m, result.WorkHours);
            Assert.Equal(0.5m, result.OverTimeHours);
        }

        [Fact]
        public void OvernightShift_CheckInAfterMidnight_DetectsLateProperly()
        {
            var result = AttendanceCalculator.Calculate(
                new TimeOnly(0, 15),
                new TimeOnly(7, 0),
                NightShift,
                isHoliday: false,
                isWeekOff: false);

            Assert.Equal(AttendanceStatus.HalfDay, result.Status);
            Assert.Equal(135, result.LateMinutes);
            Assert.Equal(6.75m, result.WorkHours);
        }
    }
}
