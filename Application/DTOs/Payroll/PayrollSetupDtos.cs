using Application.Common;
using Application.Payroll;

namespace Application.DTOs.Payroll
{
    public class ComponentQuery : PagedQuery
    {
        public bool ActiveOnly { get; set; }
    }

    public class PayrollComponentDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    public class SavePayrollComponentDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class OvertimeRuleDto
    {
        public int Id { get; set; }
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public decimal Multiplier { get; set; }
        public int MinOTHours { get; set; }
        public int MaxOTHours { get; set; }
    }

    public class SaveOvertimeRuleDto
    {
        public int GradeId { get; set; }
        public decimal Multiplier { get; set; }
        public int MinOTHours { get; set; }
        public int MaxOTHours { get; set; }
    }

    public class GradeComponentDto
    {
        public int Id { get; set; }
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public int ComponentId { get; set; }
        public string ComponentName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
    }

    public class SaveGradeComponentDto
    {
        public int GradeId { get; set; }
        public int ComponentId { get; set; }
        public decimal Amount { get; set; }
    }

    public class GradeFundDto
    {
        public int Id { get; set; }
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public int FundId { get; set; }
        public string FundName { get; set; } = string.Empty;
        public decimal EmployeeSharePercent { get; set; }
        public decimal EmployerSharePercent { get; set; }
    }

    public class SaveGradeFundDto
    {
        public int GradeId { get; set; }
        public int FundId { get; set; }
        public decimal EmployeeSharePercent { get; set; }
        public decimal EmployerSharePercent { get; set; }
    }

    public class EmployeeComponentOverrideDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public int ComponentId { get; set; }
        public string ComponentName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
    }

    public class UpsertEmployeeAllowanceOverrideDto
    {
        public int AllowanceId { get; set; }
        public decimal Amount { get; set; }
    }

    public class UpsertEmployeeDeductionOverrideDto
    {
        public int DeductionId { get; set; }
        public decimal Amount { get; set; }
    }

    public class EmployeeFundOverrideDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public int FundId { get; set; }
        public string FundName { get; set; } = string.Empty;
        public decimal EmployeeSharePercent { get; set; }
        public decimal EmployerSharePercent { get; set; }
    }

    public class UpsertEmployeeFundOverrideDto
    {
        public int FundId { get; set; }
        public decimal EmployeeSharePercent { get; set; }
        public decimal EmployerSharePercent { get; set; }
    }

    public class MonthComponentQuery : PagedQuery
    {
        public int? EmployeeId { get; set; }
        public int? Year { get; set; }
        public int? Month { get; set; }
    }

    public class MonthAdditionDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public int ComponentId { get; set; }
        public string ComponentName { get; set; } = string.Empty;
        public DateTime Month { get; set; }
        public int Year { get; set; }
        public int MonthNumber { get; set; }
        public decimal Amount { get; set; }
    }

    public class CreateMonthAdditionDto
    {
        public int EmployeeId { get; set; }
        public int ComponentId { get; set; }
        public int Year { get; set; }
        public int Month { get; set; }
        public decimal Amount { get; set; }
    }

    public class SalaryStructureDto
    {
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public decimal BasicSalary { get; set; }
        public int Year { get; set; }
        public int Month { get; set; }
        public List<ResolvedComponent> Allowances { get; set; } = new();
        public List<ResolvedComponent> Deductions { get; set; } = new();
        public List<ResolvedFundAmount> Funds { get; set; } = new();
        public OvertimeRuleInput? OvertimeRule { get; set; }
        public decimal TotalAllowances { get; set; }
        public decimal TotalDeductions { get; set; }
        public decimal FundEmployee { get; set; }
        public decimal FundEmployer { get; set; }
        public decimal EstimatedGross { get; set; }
    }
}
