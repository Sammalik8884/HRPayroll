using Application.Common;
using Application.DTOs.MasterData;

namespace Application.Interfaces
{
    public interface IGeoLocationService
    {
        Task<List<GeoNodeDto>> GetTreeAsync(CancellationToken ct = default);
        Task<List<GeoLocationDto>> GetChildrenAsync(int id, CancellationToken ct = default);
        Task<List<GeoNodeDto>> GetDescendantsAsync(int id, CancellationToken ct = default);
        Task<GeoLocationDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<GeoLocationDto> CreateAsync(CreateGeoLocationDto dto, CancellationToken ct = default);
        Task<GeoLocationDto> UpdateAsync(int id, UpdateGeoLocationDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface ILocationService
    {
        Task<PagedResult<LocationDto>> GetPagedAsync(LocationQuery query, CancellationToken ct = default);
        Task<LocationDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<LocationDto> CreateAsync(CreateLocationDto dto, CancellationToken ct = default);
        Task<LocationDto> UpdateAsync(int id, UpdateLocationDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface IDepartmentLocationService
    {
        Task<List<DepartmentLocationItemDto>> GetByDepartmentAsync(int departmentId, CancellationToken ct = default);
        Task<List<DepartmentLocationItemDto>> SetAsync(int departmentId, SetDepartmentLocationsDto dto, CancellationToken ct = default);
    }

    public interface ILeaveTypeService
    {
        Task<PagedResult<LeaveTypeDto>> GetPagedAsync(PagedQuery query, CancellationToken ct = default);
        Task<LeaveTypeDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<LeaveTypeDto> CreateAsync(CreateLeaveTypeDto dto, CancellationToken ct = default);
        Task<LeaveTypeDto> UpdateAsync(int id, UpdateLeaveTypeDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface IPublicHolidayService
    {
        Task<PagedResult<PublicHolidayDto>> GetPagedAsync(PublicHolidayQuery query, CancellationToken ct = default);
        Task<PublicHolidayDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<PublicHolidayDto> CreateAsync(CreatePublicHolidayDto dto, CancellationToken ct = default);
        Task<PublicHolidayDto> UpdateAsync(int id, UpdatePublicHolidayDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface IFiscalCalendarService
    {
        Task<PagedResult<FiscalCalendarDto>> GetPagedAsync(PagedQuery query, CancellationToken ct = default);
        Task<FiscalCalendarDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<FiscalCalendarDto> CreateAsync(CreateFiscalCalendarDto dto, CancellationToken ct = default);
        Task<FiscalCalendarDto> UpdateAsync(int id, UpdateFiscalCalendarDto dto, CancellationToken ct = default);
        Task<FiscalCalendarDto> SetCurrentAsync(int id, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface ISystemDefaultService
    {
        Task<List<SystemDefaultDto>> GetAllAsync(CancellationToken ct = default);
        Task<List<SystemDefaultDto>> BulkUpsertAsync(BulkUpdateSystemDefaultsDto dto, CancellationToken ct = default);
    }
}
