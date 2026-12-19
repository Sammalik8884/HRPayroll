namespace Application.Payroll
{
    public sealed record SettlementCalculationResult(
        decimal YearsOfService,
        decimal GratuityAmount,
        decimal LeaveEncashmentAmount,
        decimal PendingSalary,
        decimal OutstandingLoan,
        decimal AdvanceRecovery,
        decimal OtherDeductions,
        decimal NetSettlement);

    public static class SettlementCalculator
    {
        public static SettlementCalculationResult Calculate(
            decimal basicSalary,
            decimal daysBasis,
            DateTime joiningDate,
            DateTime lastWorkingDate,
            decimal gratuityDaysPerYear,
            decimal gratuityMinYears,
            decimal paidLeaveBalanceDays,
            decimal pendingSalaryDays,
            decimal outstandingLoan,
            decimal advanceRecovery,
            decimal otherDeductions)
        {
            decimal dailyRate = daysBasis > 0m ? basicSalary / daysBasis : 0m;

            double rawDays = Math.Max(0d, (lastWorkingDate.Date - joiningDate.Date).TotalDays);
            decimal yearsOfService = PayrollContext.RoundMoney((decimal)(rawDays / 365.25d));

            decimal gratuity = yearsOfService >= gratuityMinYears
                ? PayrollContext.RoundMoney(dailyRate * gratuityDaysPerYear * yearsOfService)
                : 0m;

            decimal leaveEnc = PayrollContext.RoundMoney(dailyRate * Math.Max(0m, paidLeaveBalanceDays));
            decimal pending = PayrollContext.RoundMoney(dailyRate * Math.Max(0m, pendingSalaryDays));

            decimal loan = PayrollContext.RoundMoney(Math.Max(0m, outstandingLoan));
            decimal advance = PayrollContext.RoundMoney(Math.Max(0m, advanceRecovery));
            decimal other = PayrollContext.RoundMoney(Math.Max(0m, otherDeductions));

            decimal net = PayrollContext.RoundMoney(gratuity + leaveEnc + pending - loan - advance - other);

            return new SettlementCalculationResult(
                yearsOfService,
                gratuity,
                leaveEnc,
                pending,
                loan,
                advance,
                other,
                net);
        }
    }
}
