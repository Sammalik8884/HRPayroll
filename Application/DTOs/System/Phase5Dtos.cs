using Application.Common;

namespace Application.DTOs.System
{
    public class AuditLogQuery : PagedQuery
    {
        public string? EntityName { get; set; }
        public string? Action { get; set; }
        public string? ChangedBy { get; set; }
        public string? EntityId { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
    }

    public class AuditLogDto
    {
        public int Id { get; set; }
        public string EntityName { get; set; } = string.Empty;
        public string EntityId { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty;
        public string ChangedBy { get; set; } = string.Empty;
        public DateTime ChangedAt { get; set; }
        public string? OldValues { get; set; }
        public string NewValues { get; set; } = string.Empty;
    }

    public class NotificationDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string? Link { get; set; }
        public bool IsRead { get; set; }
        public DateTime? ReadAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class DashboardSummaryDto
    {
        public int ActiveEmployees { get; set; }
        public int PresentToday { get; set; }
        public int LateToday { get; set; }
        public int OnLeaveToday { get; set; }
        public int PendingLeaves { get; set; }
        public int PendingAdvances { get; set; }
        public decimal LoansOutstanding { get; set; }
        public int NewHiresThisMonth { get; set; }
        public decimal? LastPayrollNet { get; set; }
        public int? LastPayrollYear { get; set; }
        public int? LastPayrollMonth { get; set; }
    }

    public class PayrollTrendPointDto
    {
        public int Year { get; set; }
        public int Month { get; set; }
        public string Label { get; set; } = string.Empty;
        public decimal TotalGross { get; set; }
        public decimal TotalNet { get; set; }
        public int EmployeeCount { get; set; }
    }

    public class DepartmentHeadcountDto
    {
        public string DepartmentName { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public class DailyAttendanceTrendDto
    {
        public DateTime Date { get; set; }
        public string Label { get; set; } = string.Empty;
        public int Present { get; set; }
        public int Absent { get; set; }
        public int Leave { get; set; }
    }

    public class DashboardTrendsDto
    {
        public List<PayrollTrendPointDto> PayrollRuns { get; set; } = new();
        public List<DepartmentHeadcountDto> DepartmentHeadcount { get; set; } = new();
        public List<DailyAttendanceTrendDto> AttendanceLast7Days { get; set; } = new();
    }

    public sealed record SearchResultDto(
        string Type,
        int Id,
        string Title,
        string Subtitle,
        string Link);

    public sealed record ImportRowErrorDto(int RowNumber, string Field, string Message);

    public class EmployeeImportResultDto
    {
        public int TotalRows { get; set; }
        public int ValidRows { get; set; }
        public int CreatedCount { get; set; }
        public List<ImportRowErrorDto> Errors { get; set; } = new();
    }

    public class SampleSeedResultDto
    {
        public int CompaniesCreated { get; set; }
        public int DepartmentsCreated { get; set; }
        public int DesignationsCreated { get; set; }
        public int GradesCreated { get; set; }
        public int EmployeesCreated { get; set; }
        public int AttendanceRecordsCreated { get; set; }
        public int LoansCreated { get; set; }
        public int AdvancesCreated { get; set; }
        public int LeavesCreated { get; set; }
    }
}
