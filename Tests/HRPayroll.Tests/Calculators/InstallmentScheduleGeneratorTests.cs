using Application.Calculators;

namespace HRPayroll.Tests.Calculators
{
    public class InstallmentScheduleGeneratorTests
    {
        [Fact]
        public void ExactDivision_120000Over12Months_TenThousandEach()
        {
            var firstDue = new DateTime(2026, 5, 1);
            var schedule = InstallmentScheduleGenerator.Generate(120000m, 12, firstDue);

            Assert.Equal(12, schedule.Count);
            Assert.All(schedule, i => Assert.Equal(10000m, i.Amount));
            Assert.Equal(120000m, schedule.Sum(x => x.Amount));
            Assert.Equal(new DateTime(2026, 5, 1), schedule[0].DueDate);
            Assert.Equal(new DateTime(2027, 4, 1), schedule[11].DueDate);
        }

        [Fact]
        public void RoundingRemainder_100000Over3Months_FinalInstallmentTakesRemainder()
        {
            var schedule = InstallmentScheduleGenerator.Generate(100000m, 3, new DateTime(2026, 1, 15));

            Assert.Equal(3, schedule.Count);
            Assert.Equal(33333.33m, schedule[0].Amount);
            Assert.Equal(33333.33m, schedule[1].Amount);
            Assert.Equal(33333.34m, schedule[2].Amount);
            Assert.Equal(100000m, schedule.Sum(x => x.Amount));
        }

        [Fact]
        public void SmallAmountDivision_NeverProducesNegativeLastInstallment()
        {
            var schedule = InstallmentScheduleGenerator.Generate(100m, 6, new DateTime(2026, 1, 1));

            Assert.Equal(6, schedule.Count);
            Assert.All(schedule, i => Assert.True(i.Amount > 0m));
            Assert.Equal(100m, schedule.Sum(x => x.Amount));
        }
    }
}
