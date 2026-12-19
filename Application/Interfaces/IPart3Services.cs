using Application.Common;
using Application.DTOs.Attendance;
using Application.DTOs.Leave;
using Application.DTOs.Loans;
using Microsoft.AspNetCore.Http;

namespace Application.Interfaces
{
    public sealed record BiometricParseResult(
        List<BiometricPunchRow> Rows,
        List<BiometricRowErrorDto> ParseErrors);

    public interface IBiometricParser
    {
        bool CanParse(string fileName);
        Task<BiometricParseResult> ParseAsync(Stream stream, string fileName, CancellationToken ct = default);
    }

    public interface IWorkCalendarService
    {
        Task<(IReadOnlySet<DayOfWeek> Weekends, Dictionary<DateTime, string> Holidays)> GetCalendarAsync(
            DateTime fromDate,
            DateTime toDate,
            CancellationToken ct = default);
    }

    public interface IAttendanceService
    {
        Task<PagedResult<AttendanceDto>> GetPagedAsync(AttendanceQuery query, CancellationToken ct = default);
        Task<AttendanceDto> MarkAsync(MarkAttendanceDto dto, CancellationToken ct = default);
        Task<BulkAttendanceResultDto> BulkMarkAsync(BulkAttendanceDto dto, CancellationToken ct = default);
        Task<AttendanceDto> UpdateAsync(int id, UpdateAttendanceDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
        Task<BiometricUploadResultDto> UploadBiometricAsync(IFormFile file, CancellationToken ct = default);
        Task<List<AttendanceCalendarDayDto>> GetEmployeeCalendarAsync(int employeeId, int year, int month, CancellationToken ct = default);
        Task<List<AttendanceCalendarDayDto>> GetMyCalendarAsync(int year, int month, CancellationToken ct = default);
        Task<AttendanceDto> SelfPunchAsync(string? remarks, CancellationToken ct = default);
        Task<PagedResult<MonthlyAttendanceSummaryDto>> GetMonthlySummaryAsync(int year, int month, int? departmentId, PagedQuery query, CancellationToken ct = default);
        Task<DailyAttendanceSummaryDto> GetDailySummaryAsync(DateTime date, int? departmentId, CancellationToken ct = default);
        Task<MarkHolidaysResultDto> MarkHolidaysAsync(MarkHolidaysRequestDto dto, CancellationToken ct = default);
    }

    public interface IRamzanService
    {
        Task<List<RamzanSettingDto>> GetAllAsync(CancellationToken ct = default);
        Task<RamzanSettingDto> CreateAsync(SaveRamzanSettingDto dto, CancellationToken ct = default);
        Task<RamzanSettingDto> UpdateAsync(int id, SaveRamzanSettingDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
        Task<RamzanShiftMapDto> AddShiftMapAsync(int ramzanId, AddRamzanShiftMapDto dto, CancellationToken ct = default);
        Task RemoveShiftMapAsync(int ramzanId, int mapId, CancellationToken ct = default);
    }

    public interface IRosterService
    {
        Task<PagedResult<RosterDto>> GetPagedAsync(RosterQuery query, CancellationToken ct = default);
        Task<RosterDto> AssignAsync(AssignRosterDto dto, CancellationToken ct = default);
        Task<GenerateRotationResultDto> GenerateRotationAsync(GenerateRotationDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface IGradeLeaveService
    {
        Task<List<GradeLeaveDto>> GetAllAsync(int? gradeId, CancellationToken ct = default);
        Task<GradeLeaveDto> CreateAsync(SaveGradeLeaveDto dto, CancellationToken ct = default);
        Task<GradeLeaveDto> UpdateAsync(int id, SaveGradeLeaveDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface ILeaveService
    {
        Task<PagedResult<EmployeeLeaveDto>> GetPagedAsync(LeaveQuery query, CancellationToken ct = default);
        Task<PagedResult<EmployeeLeaveDto>> GetMyLeavesAsync(LeaveQuery query, CancellationToken ct = default);
        Task<PagedResult<EmployeeLeaveDto>> GetPendingApprovalsAsync(LeaveQuery query, CancellationToken ct = default);
        Task<LeaveBalanceResponseDto> GetBalanceAsync(int employeeId, int? year, CancellationToken ct = default);
        Task<LeaveBalanceResponseDto> GetMyBalanceAsync(int? year, CancellationToken ct = default);
        Task<EmployeeLeaveDto> ApplyAsync(ApplyLeaveDto dto, CancellationToken ct = default);
        Task<EmployeeLeaveDto> ApproveAsync(int id, CancellationToken ct = default);
        Task<EmployeeLeaveDto> RejectAsync(int id, LeaveActionDto dto, CancellationToken ct = default);
        Task<EmployeeLeaveDto> CancelAsync(int id, CancellationToken ct = default);
    }

    public interface ILeaveForwardService
    {
        Task<PagedResult<LeaveForwardDto>> GetPagedAsync(int? year, int? employeeId, PagedQuery query, CancellationToken ct = default);
        Task<CarryForwardResultDto> RunCarryForwardAsync(CarryForwardRequestDto dto, CancellationToken ct = default);
    }

    public interface ILeaveEncashService
    {
        Task<PagedResult<LeaveEncashDto>> GetPagedAsync(int? employeeId, PagedQuery query, CancellationToken ct = default);
        Task<LeaveEncashDto> CreateAsync(CreateLeaveEncashDto dto, CancellationToken ct = default);
    }

    public interface ILoanService
    {
        Task<PagedResult<LoanListDto>> GetPagedAsync(LoanQuery query, CancellationToken ct = default);
        Task<LoanDetailDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<List<LoanListDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default);
        Task<List<LoanListDto>> GetMyLoansAsync(CancellationToken ct = default);
        Task<LoanDetailDto> CreateAsync(CreateLoanDto dto, CancellationToken ct = default);
        Task<LoanDetailDto> PayNextInstallmentAsync(int id, CancellationToken ct = default);
        Task<LoanDetailDto> EarlyCloseAsync(int id, EarlyCloseLoanDto? dto, CancellationToken ct = default);
    }

    public interface IAdvanceService
    {
        Task<PagedResult<AdvanceDto>> GetPagedAsync(AdvanceQuery query, CancellationToken ct = default);
        Task<PagedResult<AdvanceDto>> GetMyAdvancesAsync(AdvanceQuery query, CancellationToken ct = default);
        Task<PagedResult<AdvanceDto>> GetPendingApprovalsAsync(AdvanceQuery query, CancellationToken ct = default);
        Task<List<AdvanceDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default);
        Task<AdvanceDto> RequestAsync(RequestAdvanceDto dto, CancellationToken ct = default);
        Task<AdvanceDto> ApproveAsync(int id, CancellationToken ct = default);
        Task<AdvanceDto> RejectAsync(int id, AdvanceActionDto dto, CancellationToken ct = default);
    }

    public interface IAdvanceRuleService
    {
        Task<List<AdvanceRuleDto>> GetAllAsync(CancellationToken ct = default);
        Task<AdvanceRuleDto> SaveAsync(SaveAdvanceRuleDto dto, int? id = null, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface IGradeAdvanceService
    {
        Task<List<GradeAdvanceDto>> GetAllAsync(int? gradeId, CancellationToken ct = default);
        Task<GradeAdvanceDto> CreateAsync(SaveGradeAdvanceDto dto, CancellationToken ct = default);
        Task<GradeAdvanceDto> UpdateAsync(int id, SaveGradeAdvanceDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
