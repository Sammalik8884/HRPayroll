using Application.Payroll;

namespace HRPayroll.Tests.Payroll
{
    public class PayrollCalculatorTests
    {
        private static readonly PayrollCalculator Engine = new();

        private static PayrollContext BuildContext(
            decimal basic = 50000m,
            PayrollSettings? settings = null,
            AttendanceInput? attendance = null,
            OvertimeRuleInput? otRule = null,
            List<ResolvedComponent>? allowances = null,
            List<ResolvedComponent>? deductions = null,
            List<ResolvedFund>? funds = null,
            List<(int Id, decimal Amount)>? encashes = null,
            LoanInstallmentInput? loan = null,
            List<(int Id, decimal Amount)>? advances = null)
        {
            return new PayrollContext
            {
                EmployeeId = 1,
                BasicSalary = basic,
                Settings = settings ?? new PayrollSettings
                {
                    DaysBasis = 30m,
                    DailyHours = 8m,
                    LateDaysPerAbsent = 3,
                    AllowNegativeNet = false,
                    EobiEnabled = false,
                    EobiEmployeeRate = 0.01m,
                    EobiEmployerRate = 0.05m,
                    MinimumWage = 37000m,
                    SessiEnabled = false,
                    SessiRate = 0.06m
                },
                Attendance = attendance ?? new AttendanceInput(26, 0, 0, 0, 0m, 0m),
                OvertimeRule = otRule,
                Allowances = allowances ?? new(),
                Deductions = deductions ?? new(),
                Funds = funds ?? new(),
                LeaveEncashments = encashes ?? new(),
                LoanInstallment = loan,
                Advances = advances ?? new()
            };
        }

        [Fact]
        public void Test01_Absent4_ComputesAbsentDeduction6666_67()
        {
            var ctx = BuildContext(attendance: new AttendanceInput(26, 0, 0, 4, 0m, 0m));
            Engine.Calculate(ctx);
            Assert.Equal(6666.67m, ctx.AbsentDeduction);
        }

        [Fact]
        public void Test02_Overtime3HoursAt1_5x_Computes937_50()
        {
            var ctx = BuildContext(
                attendance: new AttendanceInput(26, 0, 0, 0, 3m, 0m),
                otRule: new OvertimeRuleInput(1.5m, 0, 0));
            Engine.Calculate(ctx);
            Assert.Equal(937.50m, ctx.OvertimeAmount);
        }

        [Fact]
        public void Test03_Loan5000_ComputesLoanAndNet45000()
        {
            var ctx = BuildContext(loan: new LoanInstallmentInput(1, 10, 5000m));
            Engine.Calculate(ctx);
            Assert.Equal(5000m, ctx.LoanDeduction);
            Assert.Equal(45000m, ctx.Net);
        }

        [Fact]
        public void Test04_CombinedScenario_MatchesExactGrossAndNet()
        {
            var ctx = BuildContext(
                attendance: new AttendanceInput(22, 0, 0, 4, 3m, 0m),
                otRule: new OvertimeRuleInput(1.5m, 0, 0),
                allowances: new()
                {
                    new ResolvedComponent(1, "House Rent", 10000m, null, null, 10000m, false),
                    new ResolvedComponent(2, "Medical", 5000m, null, null, 5000m, false)
                },
                loan: new LoanInstallmentInput(1, 10, 5000m));

            Engine.Calculate(ctx);

            Assert.Equal(59270.83m, ctx.Gross);
            Assert.Equal(54270.83m, ctx.Net);
        }

        [Fact]
        public void Test05_Late7WithThreshold3_Computes3333_33_ZeroThresholdYieldsZero()
        {
            var ctx = BuildContext(attendance: new AttendanceInput(26, 7, 0, 0, 0m, 0m));
            Engine.Calculate(ctx);
            Assert.Equal(2, ctx.LateDeductionDays);
            Assert.Equal(3333.33m, ctx.LateDeduction);

            var zeroRuleCtx = BuildContext(
                attendance: new AttendanceInput(26, 7, 0, 0, 0m, 0m),
                settings: new PayrollSettings { DaysBasis = 30m, DailyHours = 8m, LateDaysPerAbsent = 0 });
            Engine.Calculate(zeroRuleCtx);
            Assert.Equal(0m, zeroRuleCtx.LateDeduction);
        }

        [Fact]
        public void Test06_HalfDay2_Computes1666_67()
        {
            var ctx = BuildContext(attendance: new AttendanceInput(24, 0, 2, 0, 0m, 0m));
            Engine.Calculate(ctx);
            Assert.Equal(1666.67m, ctx.AbsentDeduction);
            Assert.Equal(25.0m, ctx.PresentDays);
        }

        [Fact]
        public void Test07_UnpaidLeave1_5_Computes2500_00()
        {
            var ctx = BuildContext(attendance: new AttendanceInput(24, 0, 0, 0, 0m, 1.5m));
            Engine.Calculate(ctx);
            Assert.Equal(2500.00m, ctx.AbsentDeduction);
        }

        [Fact]
        public void Test08_ProvidentFund8_33_AndMonthAddition()
        {
            var ctx = BuildContext(funds: new()
            {
                new ResolvedFund(1, "PF", 8.33m, 8.33m, 0m, false)
            });
            Engine.Calculate(ctx);
            Assert.Equal(4165.00m, ctx.FundEmployee);
            Assert.Equal(4165.00m, ctx.FundEmployer);
            Assert.Equal(45835.00m, ctx.Net);

            var withAdd = BuildContext(funds: new()
            {
                new ResolvedFund(1, "PF", 8.33m, 8.33m, 500m, false)
            });
            Engine.Calculate(withAdd);
            Assert.Equal(4665.00m, withAdd.FundEmployee);
            Assert.Equal(4165.00m, withAdd.FundEmployer);
        }

        [Fact]
        public void Test09_EobiEnabled_DeductsEmployeeOnlyFromNet()
        {
            var ctx = BuildContext(settings: new PayrollSettings
            {
                DaysBasis = 30m,
                DailyHours = 8m,
                LateDaysPerAbsent = 3,
                EobiEnabled = true,
                EobiEmployeeRate = 0.01m,
                EobiEmployerRate = 0.05m,
                MinimumWage = 37000m
            });
            Engine.Calculate(ctx);
            Assert.Equal(370.00m, ctx.EobiEmployee);
            Assert.Equal(1850.00m, ctx.EobiEmployer);
            Assert.Equal(49630.00m, ctx.Net);
        }

        [Fact]
        public void Test10_SessiEnabledVsDisabled()
        {
            var onCtx = BuildContext(settings: new PayrollSettings
            {
                DaysBasis = 30m,
                DailyHours = 8m,
                SessiEnabled = true,
                SessiRate = 0.06m,
                MinimumWage = 37000m
            });
            Engine.Calculate(onCtx);
            Assert.Equal(2220.00m, onCtx.Sessi);
            Assert.Equal(47780.00m, onCtx.Net);

            var offCtx = BuildContext();
            Engine.Calculate(offCtx);
            Assert.Equal(0m, offCtx.Sessi);
        }

        [Fact]
        public void Test11_Advance10000_DeductsFromNet()
        {
            var ctx = BuildContext(advances: new() { (1, 10000m) });
            Engine.Calculate(ctx);
            Assert.Equal(10000m, ctx.AdvanceDeduction);
            Assert.Equal(40000m, ctx.Net);
        }

        [Fact]
        public void Test12_Loan5000PlusAdvance10000_Net35000()
        {
            var ctx = BuildContext(
                loan: new LoanInstallmentInput(1, 5, 5000m),
                advances: new() { (2, 10000m) });
            Engine.Calculate(ctx);
            Assert.Equal(35000m, ctx.Net);
        }

        [Fact]
        public void Test13_NegativeNetClampVsAllowNegative()
        {
            var clamped = BuildContext(
                basic: 20000m,
                loan: new LoanInstallmentInput(1, 1, 30000m));
            Engine.Calculate(clamped);
            Assert.Equal(0m, clamped.Net);
            Assert.True(clamped.NetClampedToZero);

            var negativeAllowed = BuildContext(
                basic: 20000m,
                loan: new LoanInstallmentInput(1, 1, 30000m),
                settings: new PayrollSettings { DaysBasis = 30m, DailyHours = 8m, AllowNegativeNet = true });
            Engine.Calculate(negativeAllowed);
            Assert.Equal(-10000m, negativeAllowed.Net);
            Assert.False(negativeAllowed.NetClampedToZero);
        }

        [Fact]
        public void Test14_NoOtRuleWith5Hours_YieldsZeroOt()
        {
            var ctx = BuildContext(attendance: new AttendanceInput(26, 0, 0, 0, 5m, 0m), otRule: null);
            Engine.Calculate(ctx);
            Assert.Equal(0m, ctx.OvertimeAmount);
        }

        [Fact]
        public void Test15_OtMaxCapAndMinThreshold()
        {
            var capped = BuildContext(
                attendance: new AttendanceInput(26, 0, 0, 0, 50m, 0m),
                otRule: new OvertimeRuleInput(1.5m, 0, 40));
            Engine.Calculate(capped);
            Assert.Equal(40m, capped.PayableOtHours);
            Assert.Equal(12500.00m, capped.OvertimeAmount);

            var belowMin = BuildContext(
                attendance: new AttendanceInput(26, 0, 0, 0, 1m, 0m),
                otRule: new OvertimeRuleInput(1.5m, 2, 40));
            Engine.Calculate(belowMin);
            Assert.Equal(0m, belowMin.PayableOtHours);
            Assert.Equal(0m, belowMin.OvertimeAmount);
        }

        [Fact]
        public void Test16_LeaveEncashmentIncludedInTotalAllowancesAndGross()
        {
            var ctx = BuildContext(encashes: new() { (1, 3000m) });
            Engine.Calculate(ctx);
            Assert.Equal(3000m, ctx.LeaveEncashmentAmount);
            Assert.Equal(3000m, ctx.TotalAllowances);
            Assert.Equal(53000m, ctx.Gross);
        }

        [Fact]
        public void Test17_DeductionsSumIntoTotalDeductionsAndNet()
        {
            var ctx = BuildContext(deductions: new()
            {
                new ResolvedComponent(1, "Canteen", 1000m, null, null, 1000m, false),
                new ResolvedComponent(2, "Club", 500m, null, null, 500m, false)
            });
            Engine.Calculate(ctx);
            Assert.Equal(1500m, ctx.TotalDeductions);
            Assert.Equal(48500m, ctx.Net);
        }

        [Fact]
        public void Test18_ChainHas13OrderedHandlers()
        {
            Assert.Equal(13, Engine.Handlers.Count);
            for (int i = 0; i < 13; i++)
            {
                Assert.Equal(i + 1, Engine.Handlers[i].Step);
            }

            var ctx = BuildContext();
            Engine.Calculate(ctx);
            Assert.Equal(13, ctx.Steps.Count);
            Assert.Equal(Enumerable.Range(1, 13), ctx.Steps.Select(s => s.Step));
        }
    }
}
