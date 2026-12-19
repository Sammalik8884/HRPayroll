namespace Application.Payroll
{
    public sealed class PayrollSettings
    {
        public decimal DaysBasis { get; init; } = 30m;
        public decimal DailyHours { get; init; } = 8m;
        public int LateDaysPerAbsent { get; init; } = 3;
        public bool AllowNegativeNet { get; init; } = false;
        public bool EobiEnabled { get; init; }
        public decimal EobiEmployeeRate { get; init; }
        public decimal EobiEmployerRate { get; init; }
        public decimal MinimumWage { get; init; }
        public bool SessiEnabled { get; init; }
        public decimal SessiRate { get; init; }
    }

    public sealed record AttendanceInput(
        int PresentCount,
        int LateCount,
        int HalfDayCount,
        int AbsentCount,
        decimal OtHours,
        decimal UnpaidLeaveDays);

    public sealed record OvertimeRuleInput(
        decimal Multiplier,
        int MinOTHours,
        int MaxOTHours);

    public sealed record ResolvedComponent(
        int ComponentId,
        string Name,
        decimal? GradeAmount,
        decimal? OverrideAmount,
        decimal? MonthAmount,
        decimal FinalAmount,
        bool IsOverridden);

    public sealed record ResolvedFund(
        int FundId,
        string Name,
        decimal EmployeePercent,
        decimal EmployerPercent,
        decimal MonthAddition,
        bool IsOverridden);

    public sealed record ResolvedFundAmount(
        int FundId,
        string Name,
        decimal EmployeePercent,
        decimal EmployerPercent,
        decimal MonthAddition,
        decimal EmployeeAmount,
        decimal EmployerAmount,
        bool IsOverridden);

    public sealed record LoanInstallmentInput(
        int InstallmentId,
        int LoanId,
        decimal Amount);

    public sealed record PayrollStepLog(
        int Step,
        string Name,
        decimal Amount,
        string Note);

    public class PayrollContext
    {
        // Inputs
        public int EmployeeId { get; init; }
        public decimal BasicSalary { get; init; }
        public PayrollSettings Settings { get; init; } = new();
        public AttendanceInput Attendance { get; init; } = new(0, 0, 0, 0, 0m, 0m);
        public OvertimeRuleInput? OvertimeRule { get; init; }
        public List<ResolvedComponent> Allowances { get; init; } = new();
        public List<ResolvedComponent> Deductions { get; init; } = new();
        public List<ResolvedFund> Funds { get; init; } = new();
        public List<(int Id, decimal Amount)> LeaveEncashments { get; init; } = new();
        public LoanInstallmentInput? LoanInstallment { get; init; }
        public List<(int Id, decimal Amount)> Advances { get; init; } = new();

        // Derived unrounded rates
        public decimal DailyRate => Settings.DaysBasis > 0m ? BasicSalary / Settings.DaysBasis : 0m;
        public decimal HourlyRate => Settings.DailyHours > 0m ? DailyRate / Settings.DailyHours : 0m;

        // Outputs
        public decimal EffectiveAbsentDays { get; set; }
        public decimal PresentDays { get; set; }
        public decimal AbsentDeduction { get; set; }
        public int LateDeductionDays { get; set; }
        public decimal LateDeduction { get; set; }
        public decimal PayableOtHours { get; set; }
        public decimal OvertimeAmount { get; set; }
        public decimal TotalAllowances { get; set; }
        public decimal LeaveEncashmentAmount { get; set; }
        public decimal TotalDeductions { get; set; }
        public decimal FundEmployee { get; set; }
        public decimal FundEmployer { get; set; }
        public List<ResolvedFundAmount> FundAmounts { get; set; } = new();
        public decimal EobiEmployee { get; set; }
        public decimal EobiEmployer { get; set; }
        public decimal Sessi { get; set; }
        public decimal LoanDeduction { get; set; }
        public decimal AdvanceDeduction { get; set; }
        public decimal Gross { get; set; }
        public decimal Net { get; set; }
        public bool NetClampedToZero { get; set; }
        public List<PayrollStepLog> Steps { get; } = new();

        public static decimal RoundMoney(decimal value) =>
            Math.Round(value, 2, MidpointRounding.AwayFromZero);
    }

    public class PayrollBreakdown
    {
        public List<ResolvedComponent> Allowances { get; set; } = new();
        public List<ResolvedComponent> Deductions { get; set; } = new();
        public List<ResolvedFundAmount> Funds { get; set; } = new();
        public List<int> LeaveEncashIds { get; set; } = new();
        public decimal LeaveEncashmentAmount { get; set; }
        public int? LoanInstallmentId { get; set; }
        public int? LoanId { get; set; }
        public List<int> AdvanceIds { get; set; } = new();
        public decimal EobiEmployer { get; set; }
        public decimal EffectiveAbsentDays { get; set; }
        public int HalfDays { get; set; }
        public decimal UnpaidLeaveDays { get; set; }
        public int LateDeductionDays { get; set; }
        public decimal? OtMultiplier { get; set; }
        public decimal PayableOtHours { get; set; }
        public bool NetClampedToZero { get; set; }
        public List<PayrollStepLog> Steps { get; set; } = new();

        public static PayrollBreakdown FromContext(PayrollContext ctx) => new()
        {
            Allowances = ctx.Allowances.ToList(),
            Deductions = ctx.Deductions.ToList(),
            Funds = ctx.FundAmounts.ToList(),
            LeaveEncashIds = ctx.LeaveEncashments.Select(x => x.Id).ToList(),
            LeaveEncashmentAmount = ctx.LeaveEncashmentAmount,
            LoanInstallmentId = ctx.LoanInstallment?.InstallmentId,
            LoanId = ctx.LoanInstallment?.LoanId,
            AdvanceIds = ctx.Advances.Select(x => x.Id).ToList(),
            EobiEmployer = ctx.EobiEmployer,
            EffectiveAbsentDays = ctx.EffectiveAbsentDays,
            HalfDays = ctx.Attendance.HalfDayCount,
            UnpaidLeaveDays = ctx.Attendance.UnpaidLeaveDays,
            LateDeductionDays = ctx.LateDeductionDays,
            OtMultiplier = ctx.OvertimeRule?.Multiplier,
            PayableOtHours = ctx.PayableOtHours,
            NetClampedToZero = ctx.NetClampedToZero,
            Steps = ctx.Steps.ToList()
        };
    }
}
