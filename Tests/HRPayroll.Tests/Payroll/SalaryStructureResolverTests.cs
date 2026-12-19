using Application.Payroll;

namespace HRPayroll.Tests.Payroll
{
    public class SalaryStructureResolverTests
    {
        private static readonly Dictionary<int, string> Names = new()
        {
            { 1, "House Rent" },
            { 2, "Medical" },
            { 3, "Fuel Bonus" }
        };

        [Fact]
        public void GradeOnly_UsesGradeAmountAndNotOverridden()
        {
            var res = SalaryStructureResolver.ResolveComponents(
                grade: new[] { (1, 10000m) },
                overrides: Array.Empty<(int, decimal)>(),
                monthAdds: Array.Empty<(int, decimal)>(),
                names: Names);

            Assert.Single(res);
            Assert.Equal(10000m, res[0].FinalAmount);
            Assert.False(res[0].IsOverridden);
        }

        [Fact]
        public void EmployeeOverride_ReplacesGradeAndMarksOverridden()
        {
            var res = SalaryStructureResolver.ResolveComponents(
                grade: new[] { (1, 10000m) },
                overrides: new[] { (1, 12000m) },
                monthAdds: Array.Empty<(int, decimal)>(),
                names: Names);

            Assert.Single(res);
            Assert.Equal(12000m, res[0].FinalAmount);
            Assert.True(res[0].IsOverridden);
        }

        [Fact]
        public void GradePlusMonth_AddsMonthOnTop()
        {
            var res = SalaryStructureResolver.ResolveComponents(
                grade: new[] { (1, 10000m) },
                overrides: Array.Empty<(int, decimal)>(),
                monthAdds: new[] { (1, 2000m) },
                names: Names);

            Assert.Equal(12000m, res[0].FinalAmount);
            Assert.False(res[0].IsOverridden);
        }

        [Fact]
        public void OverridePlusMonth_SumsOverrideAndMonth()
        {
            var res = SalaryStructureResolver.ResolveComponents(
                grade: new[] { (1, 10000m) },
                overrides: new[] { (1, 12000m) },
                monthAdds: new[] { (1, 2000m) },
                names: Names);

            Assert.Equal(14000m, res[0].FinalAmount);
            Assert.True(res[0].IsOverridden);
        }

        [Fact]
        public void MonthOnlyComponent_HasNullGradeAmount()
        {
            var res = SalaryStructureResolver.ResolveComponents(
                grade: Array.Empty<(int, decimal)>(),
                overrides: Array.Empty<(int, decimal)>(),
                monthAdds: new[] { (3, 3500m) },
                names: Names);

            Assert.Single(res);
            Assert.Null(res[0].GradeAmount);
            Assert.Equal(3500m, res[0].MonthAmount);
            Assert.Equal(3500m, res[0].FinalAmount);
            Assert.False(res[0].IsOverridden);
        }

        [Fact]
        public void OverrideOnlyComponent_MarksOverriddenAndUsesOverride()
        {
            var res = SalaryStructureResolver.ResolveComponents(
                grade: Array.Empty<(int, decimal)>(),
                overrides: new[] { (2, 4000m) },
                monthAdds: Array.Empty<(int, decimal)>(),
                names: Names);

            Assert.Single(res);
            Assert.Null(res[0].GradeAmount);
            Assert.Equal(4000m, res[0].FinalAmount);
            Assert.True(res[0].IsOverridden);
        }

        [Fact]
        public void TwoMonthRowsForSameComponent_AreSummed()
        {
            var res = SalaryStructureResolver.ResolveComponents(
                grade: Array.Empty<(int, decimal)>(),
                overrides: Array.Empty<(int, decimal)>(),
                monthAdds: new[] { (3, 1000m), (3, 500m) },
                names: Names);

            Assert.Single(res);
            Assert.Equal(1500m, res[0].FinalAmount);
        }

        [Fact]
        public void FundOverride_ReplacesBothPercentsAndSumsMonthAddition()
        {
            var res = SalaryStructureResolver.ResolveFunds(
                gradeFunds: new[] { (1, 5m, 5m) },
                employeeFunds: new[] { (1, 8.33m, 10m) },
                monthFunds: new[] { (1, 300m), (1, 200m) },
                names: new Dictionary<int, string> { { 1, "Provident Fund" } });

            Assert.Single(res);
            Assert.Equal(8.33m, res[0].EmployeePercent);
            Assert.Equal(10m, res[0].EmployerPercent);
            Assert.Equal(500m, res[0].MonthAddition);
            Assert.True(res[0].IsOverridden);
        }
    }
}
