using Application.Common;
using Application.Payroll;
using Domain.Enums;

namespace Application.DTOs.Payroll
{
    public class PayrollRunQuery : PagedQuery
    {
        public int? Year { get; set; }
        public PayrollRunStatus? Status { get; set; }
    }

    public class PayrollRunDto
    {
        public int Id { get; set; }
        public int Year { get; set; }
        public int Month { get; set; }
        public PayrollRunStatus Status { get; set; }
        public DateTime RunDate { get; set; }
        public string RunByUserId { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public int EmployeeCount { get; set; }
        public decimal TotalGross { get; set; }
        public decimal TotalNet { get; set; }
        public DateTime? FinalizedAt { get; set; }
        public string? FinalizedBy { get; set; }
        public string? ErpSyncStatus { get; set; }
        public string? ErpVoucherNumber { get; set; }
        public string? ErpDisbursementRef { get; set; }
        public string? ErpPaymentReference { get; set; }
    }

    public class CreatePayrollRunDto
    {
        public int Year { get; set; }
        public int Month { get; set; }
        public string? Notes { get; set; }
    }

    public class PayrollRunDetailsQuery : PagedQuery
    {
        public int? DepartmentId { get; set; }
    }

    public class PayrollDetailRowDto
    {
        public int Id { get; set; }
        public int PayrollRunId { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public decimal BasicSalary { get; set; }
        public decimal TotalAllowances { get; set; }
        public decimal OvertimeAmount { get; set; }
        public decimal GrossSalary { get; set; }
        public decimal AllDeductionsTotal { get; set; }
        public decimal NetSalary { get; set; }
        public decimal PresentDays { get; set; }
        public int AbsentDays { get; set; }
        public int LateDays { get; set; }
        public decimal OvertimeHours { get; set; }
    }

    public class SimulatePayrollDto
    {
        public int EmployeeId { get; set; }
        public int Year { get; set; }
        public int Month { get; set; }
        public decimal? BasicSalaryOverride { get; set; }
    }

    public sealed record PayslipLineDto(string Name, decimal Amount, string? Meta = null);

    public class PayslipDto
    {
        public int DetailId { get; set; }
        public int PayrollRunId { get; set; }
        public int Year { get; set; }
        public int Month { get; set; }
        public PayrollRunStatus RunStatus { get; set; }
        public string CompanyName { get; set; } = "Enterprise HRM";
        public string? CompanyAddress { get; set; }

        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string DesignationName { get; set; } = string.Empty;
        public string GradeName { get; set; } = string.Empty;
        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
        public string? IBAN { get; set; }

        public decimal PresentDays { get; set; }
        public int AbsentDays { get; set; }
        public decimal EffectiveAbsentDays { get; set; }
        public int HalfDays { get; set; }
        public int LateDays { get; set; }
        public int LateDeductionDays { get; set; }
        public decimal UnpaidLeaveDays { get; set; }
        public decimal OvertimeHours { get; set; }
        public decimal PayableOtHours { get; set; }

        public decimal BasicSalary { get; set; }
        public List<PayslipLineDto> EarningsLines { get; set; } = new();
        public List<PayslipLineDto> LessFromGrossLines { get; set; } = new();
        public List<PayslipLineDto> DeductionLines { get; set; } = new();
        public List<PayslipLineDto> EmployerContributions { get; set; } = new();

        public decimal GrossSalary { get; set; }
        public decimal TotalDeductionsAndContributions { get; set; }
        public decimal NetSalary { get; set; }
        public bool NetClampedToZero { get; set; }
        public List<PayrollStepLog> Steps { get; set; } = new();
    }

    public class MyPayslipItemDto
    {
        public int DetailId { get; set; }
        public int PayrollRunId { get; set; }
        public int Year { get; set; }
        public int Month { get; set; }
        public decimal BasicSalary { get; set; }
        public decimal GrossSalary { get; set; }
        public decimal NetSalary { get; set; }
        public decimal PresentDays { get; set; }
        public int AbsentDays { get; set; }
        public DateTime? FinalizedAt { get; set; }
    }
}
