using Application.Calculators;

namespace HRPayroll.Tests.Calculators
{
    public class RosterScheduleGeneratorTests
    {
        [Fact]
        public void FourWeeksTwoShiftsOneWeekRotation_AlternatesProperly()
        {
            var start = new DateTime(2026, 4, 1);
            var end = new DateTime(2026, 4, 28);
            var segments = RosterScheduleGenerator.Generate(
                employeeIds: new[] { 10 },
                shiftIds: new[] { 1, 2 },
                startDate: start,
                endDate: end,
                rotationWeeks: 1);

            Assert.Equal(4, segments.Count);
            Assert.Equal(1, segments[0].ShiftId);
            Assert.Equal(new DateTime(2026, 4, 7), segments[0].EndDate);
            Assert.Equal(2, segments[1].ShiftId);
            Assert.Equal(new DateTime(2026, 4, 8), segments[1].StartDate);
            Assert.Equal(1, segments[2].ShiftId);
            Assert.Equal(2, segments[3].ShiftId);
            Assert.Equal(end, segments[3].EndDate);
        }

        [Fact]
        public void TwoWeekRotation_SpansTwoWeeksPerBlock()
        {
            var start = new DateTime(2026, 5, 1);
            var end = new DateTime(2026, 5, 25);
            var segments = RosterScheduleGenerator.Generate(
                employeeIds: new[] { 1, 2 },
                shiftIds: new[] { 3, 4 },
                startDate: start,
                endDate: end,
                rotationWeeks: 2);

            Assert.Equal(4, segments.Count); // 2 employees x 2 blocks
            var emp1 = segments.Where(s => s.EmployeeId == 1).ToList();
            Assert.Equal(3, emp1[0].ShiftId);
            Assert.Equal(new DateTime(2026, 5, 14), emp1[0].EndDate);
            Assert.Equal(4, emp1[1].ShiftId);
            Assert.Equal(new DateTime(2026, 5, 15), emp1[1].StartDate);
            Assert.Equal(end, emp1[1].EndDate);
        }
    }
}
