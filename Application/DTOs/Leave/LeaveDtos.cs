using Application.Common;
using Domain.Enums;

namespace Application.DTOs.Leave
{
    public class GradeLeaveDto
    {
        public int Id { get; set; }
        public int GradeId { get; set; }
        public string GradeName { get; set; } = string.Empty;
        public int LeaveTypeId { get; set; }
        public string LeaveTypeName { get; set; } = string.Empty;
        public bool IsPaid { get; set; }
        public decimal AnnualQuota { get; set; }
    }

    public class SaveGradeLeaveDto
    {
        public int GradeId { get; set; }
        public int LeaveTypeId { get; set; }
        public decimal AnnualQuota { get; set; }
    }

    public class LeaveQuery : PagedQuery
    {
        public int? EmployeeId { get; set; }
        public int? DepartmentId { get; set; }
        public int? LeaveTypeId { get; set; }
        public LeaveStatus? Status { get; set; }
        public int? Year { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
    }

    public class EmployeeLeaveDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public int LeaveTypeId { get; set; }
        public string LeaveTypeName { get; set; } = string.Empty;
        public bool IsPaid { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public decimal TotalDays { get; set; }
        public bool IsHalfDay { get; set; }
        public string? HalfDaySession { get; set; }
        public string? Reason { get; set; }
        public LeaveStatus Status { get; set; }
        public int ApprovedById { get; set; }
        public string? ApprovedByName { get; set; }
        public DateTime? ActionedAt { get; set; }
        public string? RejectionReason { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class ApplyLeaveDto
    {
        public int? EmployeeId { get; set; }
        public int LeaveTypeId { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsHalfDay { get; set; }
        public string? HalfDaySession { get; set; }
        public string? Reason { get; set; }
    }

    public class LeaveActionDto
    {
        public string? RejectionReason { get; set; }
    }

    public class LeaveBalanceItemDto
    {
        public int LeaveTypeId { get; set; }
        public string LeaveTypeName { get; set; } = string.Empty;
        public bool IsPaid { get; set; }
        public bool IsCarryForwardable { get; set; }
        public int MaxCarryForwardDays { get; set; }
        public decimal AnnualQuota { get; set; }
        public decimal CarriedForward { get; set; }
        public decimal TotalEntitled { get; set; }
        public decimal Used { get; set; }
        public decimal Pending { get; set; }
        public decimal Encashed { get; set; }
        public decimal Remaining { get; set; }
    }

    public class LeaveBalanceResponseDto
    {
        public int EmployeeId { get; set; }
        public string EmployeeName { get; set; } = string.Empty;
        public int Year { get; set; }
        public List<LeaveBalanceItemDto> Balances { get; set; } = new();
    }

    public class CarryForwardRequestDto
    {
        public int FromYear { get; set; }
    }

    public class CarryForwardResultDto
    {
        public int FromYear { get; set; }
        public int ToYear { get; set; }
        public int EmployeesProcessed { get; set; }
        public int RecordsCreated { get; set; }
    }

    public class LeaveForwardDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public int LeaveTypeId { get; set; }
        public string LeaveTypeName { get; set; } = string.Empty;
        public int FromYear { get; set; }
        public int ToYear { get; set; }
        public decimal CarriedDays { get; set; }
    }

    public class CreateLeaveEncashDto
    {
        public int EmployeeId { get; set; }
        public int LeaveTypeId { get; set; }
        public decimal Days { get; set; }
        public DateTime? EncashDate { get; set; }
    }

    public class LeaveEncashDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public int LeaveTypeId { get; set; }
        public string LeaveTypeName { get; set; } = string.Empty;
        public decimal Days { get; set; }
        public decimal Amount { get; set; }
        public DateTime EncashDate { get; set; }
        public bool IsPaid { get; set; }
        public int? PayrollRunId { get; set; }
    }
}
