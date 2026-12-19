using Application.Common;
using Domain.Enums;

namespace Application.DTOs.Loans
{
    public class LoanQuery : PagedQuery
    {
        public int? EmployeeId { get; set; }
        public int? DepartmentId { get; set; }
        public LoanStatus? Status { get; set; }
    }

    public class LoanInstallmentDto
    {
        public int Id { get; set; }
        public int InstallmentNumber { get; set; }
        public DateTime DueDate { get; set; }
        public decimal Amount { get; set; }
        public bool IsPaid { get; set; }
        public bool IsWaived { get; set; }
        public DateTime? PaidDate { get; set; }
    }

    public class LoanListDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public decimal LoanAmount { get; set; }
        public decimal RemainingBalance { get; set; }
        public int TotalInstallments { get; set; }
        public int RemainingInstallments { get; set; }
        public decimal InstallmentAmount { get; set; }
        public DateTime IssueDate { get; set; }
        public DateTime EndDate { get; set; }
        public LoanStatus Status { get; set; }
        public string? Notes { get; set; }
        public string? ErpSyncStatus { get; set; }
        public string? ErpVoucherNumber { get; set; }
        public string? ErpDisbursementRef { get; set; }
        public string? ErpPaymentReference { get; set; }
        }

    public class LoanDetailDto : LoanListDto
    {
        public List<LoanInstallmentDto> Installments { get; set; } = new();
    }

    public class CreateLoanDto
    {
        public int EmployeeId { get; set; }
        public decimal LoanAmount { get; set; }
        public int TotalInstallments { get; set; }
        public DateTime IssueDate { get; set; }
        public DateTime FirstDueDate { get; set; }
        public string? Notes { get; set; }
    }

    public class EarlyCloseLoanDto
    {
        public string? Notes { get; set; }
    }

    public class AdvanceQuery : PagedQuery
    {
        public int? EmployeeId { get; set; }
        public int? DepartmentId { get; set; }
        public AdvanceStatus? Status { get; set; }
        public int? Year { get; set; }
        public int? Month { get; set; }
    }

    public class AdvanceDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateTime RequestDate { get; set; }
        public AdvanceStatus Status { get; set; }
        public DateTime RecoveryMonth { get; set; }
        public int ApprovedById { get; set; }
        public string? ApprovedByName { get; set; }
        public bool IsRecovered { get; set; }
        public string? Reason { get; set; }
        public string? RejectionReason { get; set; }
        public string? ErpSyncStatus { get; set; }
        public string? ErpVoucherNumber { get; set; }
        public string? ErpDisbursementRef { get; set; }
        public string? ErpPaymentReference { get; set; }
    }

    public class RequestAdvanceDto
    {
        public int? EmployeeId { get; set; }
        public decimal Amount { get; set; }
        public DateTime RecoveryMonth { get; set; }
        public string? Reason { get; set; }
    }

    public class AdvanceActionDto
    {
        public string? RejectionReason { get; set; }
    }

    public class AdvanceRuleDto
    {
        public int Id { get; set; }
        public int MinServiceMonths { get; set; }
        public int MaxAdvancesPerYear { get; set; }
        public bool IsActive { get; set; }
    }

    public class SaveAdvanceRuleDto
    {
        public int MinServiceMonths { get; set; }
        public int MaxAdvancesPerYear { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class GradeAdvanceDto
    {
        public int Id { get; set; }
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public decimal MaxAmount { get; set; }
        public decimal MaxPercentOfBasic { get; set; }
    }

    public class SaveGradeAdvanceDto
    {
        public int GradeId { get; set; }
        public decimal MaxAmount { get; set; }
        public decimal MaxPercentOfBasic { get; set; }
    }
}
