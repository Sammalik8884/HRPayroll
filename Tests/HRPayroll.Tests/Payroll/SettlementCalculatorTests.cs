using Application.Payroll;

namespace HRPayroll.Tests.Payroll
{
    public class SettlementCalculatorTests
    {
        [Fact]
        public void FiveYearsService_ComputesGratuity300000()
        {
            var res = SettlementCalculator.Calculate(
                basicSalary: 60000m,
                daysBasis: 30m,
                joiningDate: new DateTime(2020, 1, 1),
                lastWorkingDate: new DateTime(2025, 1, 1),
                gratuityDaysPerYear: 30m,
                gratuityMinYears: 1m,
                paidLeaveBalanceDays: 0m,
                pendingSalaryDays: 0m,
                outstandingLoan: 0m,
                advanceRecovery: 0m,
                otherDeductions: 0m);

            Assert.Equal(5.00m, res.YearsOfService);
            Assert.Equal(300000.00m, res.GratuityAmount);
        }

        [Fact]
        public void LessThanMinYearsService_ZeroGratuity()
        {
            var res = SettlementCalculator.Calculate(
                basicSalary: 60000m,
                daysBasis: 30m,
                joiningDate: new DateTime(2024, 6, 1),
                lastWorkingDate: new DateTime(2025, 1, 1),
                gratuityDaysPerYear: 30m,
                gratuityMinYears: 1m,
                paidLeaveBalanceDays: 0m,
                pendingSalaryDays: 0m,
                outstandingLoan: 0m,
                advanceRecovery: 0m,
                otherDeductions: 0m);

            Assert.Equal(0.59m, res.YearsOfService);
            Assert.Equal(0m, res.GratuityAmount);
        }

        [Fact]
        public void FullNetSettlement_MatchesExactFormula()
        {
            var res = SettlementCalculator.Calculate(
                basicSalary: 60000m,
                daysBasis: 30m,
                joiningDate: new DateTime(2020, 1, 1),
                lastWorkingDate: new DateTime(2025, 1, 1),
                gratuityDaysPerYear: 30m,
                gratuityMinYears: 1m,
                paidLeaveBalanceDays: 10m,
                pendingSalaryDays: 15m,
                outstandingLoan: 50000m,
                advanceRecovery: 10000m,
                otherDeductions: 5000m);

            Assert.Equal(300000.00m, res.GratuityAmount);
            Assert.Equal(20000.00m, res.LeaveEncashmentAmount);
            Assert.Equal(30000.00m, res.PendingSalary);
            Assert.Equal(285000.00m, res.NetSettlement);
        }
    }
}
