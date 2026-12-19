using Application.Common;

namespace Application.DTOs.Payroll
{
    public class SettlementQuery : PagedQuery
    {
        public bool? IsFinal { get; set; }
    }

    public class CalculateSettlementDto
    {
        public int EmployeeId { get; set; }
        public DateTime LastWorkingDate { get; set; }
        public string SeparationType { get; set; } = "Resignation";
        public decimal OtherDeductions { get; set; }
        public string? Notes { get; set; }
    }

    public class SettlementPreviewDto
    {
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string GradeName { get; set; } = string.Empty;
        public DateTime JoiningDate { get; set; }
        public DateTime LastWorkingDate { get; set; }
        public string SeparationType { get; set; } = "Resignation";
        public decimal BasicSalary { get; set; }
        public decimal YearsOfService { get; set; }
        public decimal PaidLeaveBalanceDays { get; set; }
        public decimal PendingSalaryDays { get; set; }
        public decimal GratuityAmount { get; set; }
        public decimal LeaveEncashmentAmount { get; set; }
        public decimal PendingSalary { get; set; }
        public decimal OutstandingLoan { get; set; }
        public decimal AdvanceRecovery { get; set; }
        public decimal OtherDeductions { get; set; }
        public decimal NetSettlement { get; set; }
        public string? Notes { get; set; }
    }

    public class SettlementDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public DateTime SettlementDate { get; set; }
        public DateTime LastWorkingDate { get; set; }
        public string SeparationType { get; set; } = string.Empty;
        public decimal YearsOfService { get; set; }
        public decimal GratuityAmount { get; set; }
        public decimal LeaveEncashmentAmount { get; set; }
        public decimal PendingSalary { get; set; }
        public decimal OutstandingLoan { get; set; }
        public decimal AdvanceRecovery { get; set; }
        public decimal OtherDeductions { get; set; }
        public decimal NetSettlement { get; set; }
        public bool IsFinal { get; set; }
        public string? ErpSyncStatus { get; set; }
        public string? ErpVoucherNumber { get; set; }
        public string? ErpDisbursementRef { get; set; }
        public string? ErpPaymentReference { get; set; }
        public string? Notes { get; set; }
    }
}
