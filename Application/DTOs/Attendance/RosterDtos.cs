using Application.Common;

namespace Application.DTOs.Attendance
{
    public class RamzanShiftMapDto
    {
        public int Id { get; set; }
        public int RamzanSettingId { get; set; }
        public int? OriginalShiftId { get; set; }
        public string? OriginalShiftName { get; set; }
        public int ShiftId { get; set; }
        public string ShiftName { get; set; } = string.Empty;
        public TimeOnly StartTime { get; set; }
        public TimeOnly EndTime { get; set; }
        public decimal StandardHours { get; set; }
    }

    public class RamzanSettingDto
    {
        public int Id { get; set; }
        public int Year { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsActive { get; set; }
        public List<RamzanShiftMapDto> ShiftMappings { get; set; } = new();
    }

    public class SaveRamzanSettingDto
    {
        public int Year { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class AddRamzanShiftMapDto
    {
        public int? OriginalShiftId { get; set; }
        public int ShiftId { get; set; }
    }

    public class RosterQuery : PagedQuery
    {
        public int? EmployeeId { get; set; }
        public int? DepartmentId { get; set; }
        public int? ShiftId { get; set; }
        public DateTime? ActiveOnDate { get; set; }
    }

    public class RosterDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeCode { get; set; } = string.Empty;
        public string EmployeeName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public int ShiftId { get; set; }
        public string ShiftName { get; set; } = string.Empty;
        public TimeOnly ShiftStartTime { get; set; }
        public TimeOnly ShiftEndTime { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsActive { get; set; }
    }

    public class AssignRosterDto
    {
        public int EmployeeId { get; set; }
        public int ShiftId { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class GenerateRotationDto
    {
        public List<int> EmployeeIds { get; set; } = new();
        public List<int> ShiftIds { get; set; } = new();
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public int RotationWeeks { get; set; } = 1;
    }

    public class GenerateRotationResultDto
    {
        public int EmployeesProcessed { get; set; }
        public int RostersCreated { get; set; }
        public int OverlappingRostersReplaced { get; set; }
    }
}
