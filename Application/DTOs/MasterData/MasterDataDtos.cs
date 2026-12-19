using Application.Common;

namespace Application.DTOs.MasterData
{
    // GeoLocation
    public class GeoLocationDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public int? ParentId { get; set; }
        public string? ParentName { get; set; }
    }

    public class GeoNodeDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public int? ParentId { get; set; }
        public int Level { get; set; }
        public string Path { get; set; } = string.Empty;
    }

    public class CreateGeoLocationDto
    {
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public int? ParentId { get; set; }
    }

    public class UpdateGeoLocationDto
    {
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public int? ParentId { get; set; }
    }

    // Location
    public class LocationQuery : PagedQuery
    {
        public int? GeoLocationId { get; set; }
        public bool? IsActive { get; set; }
    }

    public class LocationDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public int GeoLocationId { get; set; }
        public string GeoLocationName { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    public class CreateLocationDto
    {
        public string Name { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public int GeoLocationId { get; set; }
    }

    public class UpdateLocationDto
    {
        public string Name { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public int GeoLocationId { get; set; }
        public bool IsActive { get; set; } = true;
    }

    // DepartmentLocation
    public class DepartmentLocationItemDto
    {
        public int LocationId { get; set; }
        public string LocationName { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string GeoLocationName { get; set; } = string.Empty;
    }

    public class SetDepartmentLocationsDto
    {
        public List<int> LocationIds { get; set; } = new();
    }

    // LeaveType
    public class LeaveTypeDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public bool IsPaid { get; set; }
        public bool IsCarryForwardable { get; set; }
        public int MaxCarryForwardDays { get; set; }
    }

    public class CreateLeaveTypeDto
    {
        public string Name { get; set; } = string.Empty;
        public bool IsPaid { get; set; } = true;
        public bool IsCarryForwardable { get; set; } = true;
        public int MaxCarryForwardDays { get; set; }
    }

    public class UpdateLeaveTypeDto
    {
        public string Name { get; set; } = string.Empty;
        public bool IsPaid { get; set; } = true;
        public bool IsCarryForwardable { get; set; } = true;
        public int MaxCarryForwardDays { get; set; }
    }

    // PublicHoliday
    public class PublicHolidayQuery : PagedQuery
    {
        public int? Year { get; set; }
    }

    public class PublicHolidayDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public bool IsRecurringYearly { get; set; }
    }

    public class CreatePublicHolidayDto
    {
        public string Name { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public bool IsRecurringYearly { get; set; }
    }

    public class UpdatePublicHolidayDto
    {
        public string Name { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public bool IsRecurringYearly { get; set; }
    }

    // FiscalCalendar
    public class FiscalCalendarDto
    {
        public int Id { get; set; }
        public int Year { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsCurrent { get; set; }
    }

    public class CreateFiscalCalendarDto
    {
        public int Year { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsCurrent { get; set; }
    }

    public class UpdateFiscalCalendarDto
    {
        public int Year { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool IsCurrent { get; set; }
    }

    // SystemDefault
    public class SystemDefaultDto
    {
        public string Key { get; set; } = string.Empty;
        public string Value { get; set; } = string.Empty;
    }

    public class BulkUpdateSystemDefaultsDto
    {
        public List<SystemDefaultDto> Items { get; set; } = new();
    }
}
