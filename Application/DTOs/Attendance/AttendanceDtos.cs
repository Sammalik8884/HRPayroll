using Application.Common;
using Domain.Enums;

namespace Application.DTOs.Attendance
{
    public class AttendanceQuery : PagedQuery
    {
        public int? EmployeeId { get; set; }
        public int? DepartmentId { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
        public AttendanceStatus? Status { get; set; }
    }

    public class AttendanceDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public DateTime AttendanceDate { get; set; }
        public TimeOnly? TimeIn { get; set; }
        public TimeOnly? TimeOut { get; set; }
        public AttendanceStatus Status { get; set; }
        public decimal? WorkHours { get; set; }
        public decimal? OTHours { get; set; }
        public int LateMinutes { get; set; }
        public int ShiftId { get; set; }
        public string ShiftName { get; set; } = string.Empty;
        public bool IsManualEntry { get; set; }
        public string? Remarks { get; set; }
    }

    public class MarkAttendanceDto
    {
        public int EmployeeId { get; set; }
        public DateTime AttendanceDate { get; set; }
        public TimeOnly? TimeIn { get; set; }
        public TimeOnly? TimeOut { get; set; }
        public int? ShiftId { get; set; }
        public AttendanceStatus? Status { get; set; }
        public string? Remarks { get; set; }
    }

    public class BulkAttendanceItemDto
    {
        public int EmployeeId { get; set; }
        public TimeOnly? TimeIn { get; set; }
        public TimeOnly? TimeOut { get; set; }
        public int? ShiftId { get; set; }
        public AttendanceStatus? Status { get; set; }
        public string? Remarks { get; set; }
    }

    public class BulkAttendanceDto
    {
        public DateTime AttendanceDate { get; set; }
        public List<BulkAttendanceItemDto> Items { get; set; } = new();
    }

    public class UpdateAttendanceDto
    {
        public TimeOnly? TimeIn { get; set; }
        public TimeOnly? TimeOut { get; set; }
        public int? ShiftId { get; set; }
        public AttendanceStatus? Status { get; set; }
        public string? Remarks { get; set; }
    }

    public class BulkAttendanceResultDto
    {
        public int ProcessedCount { get; set; }
        public int CreatedCount { get; set; }
        public int UpdatedCount { get; set; }
    }

    public record BiometricPunchRow(
        int RowNumber,
        string EmployeeCode,
        DateTime Date,
        TimeOnly? TimeIn,
        TimeOnly? TimeOut);

    public class BiometricRowErrorDto
    {
        public int RowNumber { get; set; }
        public string? EmployeeCode { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    public class BiometricUploadResultDto
    {
        public int TotalRows { get; set; }
        public int ProcessedCount { get; set; }
        public int InsertedCount { get; set; }
        public int UpdatedCount { get; set; }
        public int SkippedCount { get; set; }
        public List<BiometricRowErrorDto> Errors { get; set; } = new();
    }

    public class AttendanceCalendarDayDto
    {
        public DateTime Date { get; set; }
        public string DayName { get; set; } = string.Empty;
        public bool IsWeekend { get; set; }
        public bool IsHoliday { get; set; }
        public string? HolidayName { get; set; }
        public AttendanceStatus? Status { get; set; }
        public TimeOnly? TimeIn { get; set; }
        public TimeOnly? TimeOut { get; set; }
        public decimal? WorkHours { get; set; }
        public decimal? OTHours { get; set; }
        public int LateMinutes { get; set; }
        public string? ShiftName { get; set; }
    }

    public class MonthlyAttendanceSummaryDto
    {
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public int PresentDays { get; set; }
        public int AbsentDays { get; set; }
        public int LateDays { get; set; }
        public int HalfDays { get; set; }
        public int LeaveDays { get; set; }
        public int HolidayDays { get; set; }
        public int WeekOffDays { get; set; }
        public decimal TotalWorkHours { get; set; }
        public decimal TotalOTHours { get; set; }
        public int TotalLateMinutes { get; set; }
    }

    public class DailyAttendanceSummaryDto
    {
        public DateTime Date { get; set; }
        public int TotalActiveEmployees { get; set; }
        public int MarkedCount { get; set; }
        public int PresentCount { get; set; }
        public int LateCount { get; set; }
        public int HalfDayCount { get; set; }
        public int LeaveCount { get; set; }
        public int AbsentCount { get; set; }
        public int HolidayCount { get; set; }
        public int WeekOffCount { get; set; }
        public int UnmarkedCount { get; set; }
    }

    public class MarkHolidaysRequestDto
    {
        public int Year { get; set; }
        public int? Month { get; set; }
    }

    public class MarkHolidaysResultDto
    {
        public int DatesProcessed { get; set; }
        public int RecordsCreated { get; set; }
        public int RecordsUpdated { get; set; }
    }

    public class SelfPunchDto
    {
        public string? Remarks { get; set; }
    }
}
