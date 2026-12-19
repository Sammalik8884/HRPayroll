namespace Application.Payroll.Handlers
{
    public sealed class AttendanceSummaryHandler : IPayrollHandler
    {
        public int Step => 1;
        public string Name => "Attendance Summary";

        public void Handle(PayrollContext ctx)
        {
            var a = ctx.Attendance;
            ctx.PresentDays = a.PresentCount + a.LateCount + (0.5m * a.HalfDayCount);
            ctx.EffectiveAbsentDays = a.AbsentCount + (0.5m * a.HalfDayCount) + a.UnpaidLeaveDays;

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.EffectiveAbsentDays,
                $"Present={ctx.PresentDays:0.##}, EffectiveAbsent={ctx.EffectiveAbsentDays:0.##}"));
        }
    }

    public sealed class AbsentDeductionHandler : IPayrollHandler
    {
        public int Step => 2;
        public string Name => "Absent Deduction";

        public void Handle(PayrollContext ctx)
        {
            ctx.AbsentDeduction = PayrollContext.RoundMoney(ctx.DailyRate * ctx.EffectiveAbsentDays);
            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.AbsentDeduction,
                $"{ctx.EffectiveAbsentDays:0.##} day(s) @ {ctx.DailyRate:0.00}/day"));
        }
    }

    public sealed class LateDeductionHandler : IPayrollHandler
    {
        public int Step => 3;
        public string Name => "Late Deduction";

        public void Handle(PayrollContext ctx)
        {
            int threshold = ctx.Settings.LateDaysPerAbsent;
            if (threshold > 0 && ctx.Attendance.LateCount >= threshold)
            {
                ctx.LateDeductionDays = ctx.Attendance.LateCount / threshold;
                ctx.LateDeduction = PayrollContext.RoundMoney(ctx.DailyRate * ctx.LateDeductionDays);
            }
            else
            {
                ctx.LateDeductionDays = 0;
                ctx.LateDeduction = 0m;
            }

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.LateDeduction,
                $"Late={ctx.Attendance.LateCount}, Threshold={threshold}, DeductDays={ctx.LateDeductionDays}"));
        }
    }

    public sealed class OvertimeHandler : IPayrollHandler
    {
        public int Step => 4;
        public string Name => "Overtime";

        public void Handle(PayrollContext ctx)
        {
            var rule = ctx.OvertimeRule;
            decimal rawOt = ctx.Attendance.OtHours;

            if (rule is null || rawOt <= 0m || rawOt < rule.MinOTHours)
            {
                ctx.PayableOtHours = 0m;
                ctx.OvertimeAmount = 0m;
                ctx.Steps.Add(new PayrollStepLog(Step, Name, 0m, rule is null ? "No grade OT rule" : "Below min OT threshold"));
                return;
            }

            decimal payable = rule.MaxOTHours > 0 ? Math.Min(rawOt, rule.MaxOTHours) : rawOt;
            ctx.PayableOtHours = payable;
            ctx.OvertimeAmount = PayrollContext.RoundMoney(ctx.HourlyRate * payable * rule.Multiplier);

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.OvertimeAmount,
                $"{payable:0.##}h x {rule.Multiplier:0.##} @ {ctx.HourlyRate:0.00}/h"));
        }
    }

    public sealed class AllowanceHandler : IPayrollHandler
    {
        public int Step => 5;
        public string Name => "Allowances & Encashment";

        public void Handle(PayrollContext ctx)
        {
            decimal allowancesSum = ctx.Allowances.Sum(a => a.FinalAmount);
            decimal encashSum = ctx.LeaveEncashments.Sum(e => e.Amount);

            ctx.LeaveEncashmentAmount = PayrollContext.RoundMoney(encashSum);
            ctx.TotalAllowances = PayrollContext.RoundMoney(allowancesSum + encashSum);

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.TotalAllowances,
                $"{ctx.Allowances.Count} allowance(s) + encashment {ctx.LeaveEncashmentAmount:N2}"));
        }
    }

    public sealed class DeductionHandler : IPayrollHandler
    {
        public int Step => 6;
        public string Name => "Fixed Deductions";

        public void Handle(PayrollContext ctx)
        {
            ctx.TotalDeductions = PayrollContext.RoundMoney(ctx.Deductions.Sum(d => d.FinalAmount));
            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.TotalDeductions,
                $"{ctx.Deductions.Count} deduction component(s)"));
        }
    }

    public sealed class FundHandler : IPayrollHandler
    {
        public int Step => 7;
        public string Name => "Provident / Welfare Funds";

        public void Handle(PayrollContext ctx)
        {
            var computed = new List<ResolvedFundAmount>(ctx.Funds.Count);
            decimal totalEmp = 0m;
            decimal totalEr = 0m;

            foreach (var f in ctx.Funds)
            {
                decimal empAmt = PayrollContext.RoundMoney((ctx.BasicSalary * f.EmployeePercent / 100m) + f.MonthAddition);
                decimal erAmt = PayrollContext.RoundMoney(ctx.BasicSalary * f.EmployerPercent / 100m);

                computed.Add(new ResolvedFundAmount(
                    f.FundId,
                    f.Name,
                    f.EmployeePercent,
                    f.EmployerPercent,
                    f.MonthAddition,
                    empAmt,
                    erAmt,
                    f.IsOverridden));

                totalEmp += empAmt;
                totalEr += erAmt;
            }

            ctx.FundAmounts = computed;
            ctx.FundEmployee = PayrollContext.RoundMoney(totalEmp);
            ctx.FundEmployer = PayrollContext.RoundMoney(totalEr);

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.FundEmployee,
                $"Employee={ctx.FundEmployee:N2}, Employer={ctx.FundEmployer:N2}"));
        }
    }

    public sealed class EobiHandler : IPayrollHandler
    {
        public int Step => 8;
        public string Name => "EOBI Contribution";

        public void Handle(PayrollContext ctx)
        {
            if (ctx.Settings.EobiEnabled)
            {
                ctx.EobiEmployee = PayrollContext.RoundMoney(ctx.Settings.MinimumWage * ctx.Settings.EobiEmployeeRate);
                ctx.EobiEmployer = PayrollContext.RoundMoney(ctx.Settings.MinimumWage * ctx.Settings.EobiEmployerRate);
            }
            else
            {
                ctx.EobiEmployee = 0m;
                ctx.EobiEmployer = 0m;
            }

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.EobiEmployee,
                ctx.Settings.EobiEnabled
                    ? $"Emp={ctx.EobiEmployee:N2}, Employer={ctx.EobiEmployer:N2}"
                    : "Disabled"));
        }
    }

    public sealed class SessiHandler : IPayrollHandler
    {
        public int Step => 9;
        public string Name => "SESSI Contribution";

        public void Handle(PayrollContext ctx)
        {
            ctx.Sessi = ctx.Settings.SessiEnabled
                ? PayrollContext.RoundMoney(ctx.Settings.MinimumWage * ctx.Settings.SessiRate)
                : 0m;

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.Sessi,
                ctx.Settings.SessiEnabled ? $"MinWage {ctx.Settings.MinimumWage:N0} x {ctx.Settings.SessiRate:P2}" : "Disabled"));
        }
    }

    public sealed class LoanDeductionHandler : IPayrollHandler
    {
        public int Step => 10;
        public string Name => "Loan Installment";

        public void Handle(PayrollContext ctx)
        {
            ctx.LoanDeduction = ctx.LoanInstallment is not null
                ? PayrollContext.RoundMoney(ctx.LoanInstallment.Amount)
                : 0m;

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.LoanDeduction,
                ctx.LoanInstallment is not null ? $"Installment #{ctx.LoanInstallment.InstallmentId}" : "No installment due"));
        }
    }

    public sealed class AdvanceDeductionHandler : IPayrollHandler
    {
        public int Step => 11;
        public string Name => "Advance Recovery";

        public void Handle(PayrollContext ctx)
        {
            ctx.AdvanceDeduction = PayrollContext.RoundMoney(ctx.Advances.Sum(a => a.Amount));
            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.AdvanceDeduction,
                ctx.Advances.Count > 0 ? $"{ctx.Advances.Count} advance(s)" : "None"));
        }
    }

    public sealed class GrossSalaryHandler : IPayrollHandler
    {
        public int Step => 12;
        public string Name => "Gross Salary";

        public void Handle(PayrollContext ctx)
        {
            ctx.Gross = PayrollContext.RoundMoney(
                ctx.BasicSalary
                + ctx.TotalAllowances
                + ctx.OvertimeAmount
                - ctx.AbsentDeduction
                - ctx.LateDeduction);

            ctx.Steps.Add(new PayrollStepLog(Step, Name, ctx.Gross, "Basic + Allowances + OT - Absent - Late"));
        }
    }

    public sealed class NetSalaryHandler : IPayrollHandler
    {
        public int Step => 13;
        public string Name => "Net Salary";

        public void Handle(PayrollContext ctx)
        {
            decimal rawNet = PayrollContext.RoundMoney(
                ctx.Gross
                - ctx.TotalDeductions
                - ctx.FundEmployee
                - ctx.EobiEmployee
                - ctx.Sessi
                - ctx.LoanDeduction
                - ctx.AdvanceDeduction);

            if (rawNet < 0m && !ctx.Settings.AllowNegativeNet)
            {
                ctx.Net = 0m;
                ctx.NetClampedToZero = true;
            }
            else
            {
                ctx.Net = rawNet;
                ctx.NetClampedToZero = false;
            }

            ctx.Steps.Add(new PayrollStepLog(
                Step,
                Name,
                ctx.Net,
                ctx.NetClampedToZero ? $"Clamped negative net ({rawNet:N2}) to 0" : "Final payable"));
        }
    }
}
