using Application.Common;
using Application.DTOs.Attendance;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/attendance")]
    public class AttendanceController : ControllerBase
    {
        private readonly IAttendanceService _service;

        public AttendanceController(IAttendanceService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.AttendanceView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] AttendanceQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<AttendanceDto>>.Ok(result));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPost("mark")]
        public async Task<IActionResult> Mark([FromBody] MarkAttendanceDto dto, CancellationToken ct)
        {
            var result = await _service.MarkAsync(dto, ct);
            return Ok(ApiResponse<AttendanceDto>.Ok(result, "Attendance marked."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPost("bulk")]
        public async Task<IActionResult> BulkMark([FromBody] BulkAttendanceDto dto, CancellationToken ct)
        {
            var result = await _service.BulkMarkAsync(dto, ct);
            return Ok(ApiResponse<BulkAttendanceResultDto>.Ok(result, "Bulk attendance saved."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateAttendanceDto dto, CancellationToken ct)
        {
            var result = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<AttendanceDto>.Ok(result, "Attendance updated."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Attendance record deleted."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [RequestSizeLimit(12 * 1024 * 1024)]
        [HttpPost("upload")]
        public async Task<IActionResult> UploadBiometric(IFormFile file, CancellationToken ct)
        {
            var result = await _service.UploadBiometricAsync(file, ct);
            return Ok(ApiResponse<BiometricUploadResultDto>.Ok(result, "Biometric upload processed."));
        }

        [RequirePermission(Permissions.AttendanceView)]
        [HttpGet("calendar")]
        public async Task<IActionResult> GetCalendar(
            [FromQuery] int employeeId,
            [FromQuery] int year,
            [FromQuery] int month,
            CancellationToken ct)
        {
            var result = await _service.GetEmployeeCalendarAsync(employeeId, year, month, ct);
            return Ok(ApiResponse<List<AttendanceCalendarDayDto>>.Ok(result));
        }

        [HttpGet("my-calendar")]
        public async Task<IActionResult> GetMyCalendar(
            [FromQuery] int year,
            [FromQuery] int month,
            CancellationToken ct)
        {
            var result = await _service.GetMyCalendarAsync(year, month, ct);
            return Ok(ApiResponse<List<AttendanceCalendarDayDto>>.Ok(result));
        }

        [HttpPost("my-punch")]
        public async Task<IActionResult> SelfPunch([FromBody] SelfPunchDto? dto, CancellationToken ct)
        {
            var result = await _service.SelfPunchAsync(dto?.Remarks, ct);
            var msg = result.TimeOut.HasValue ? "Checked out successfully." : "Checked in successfully.";
            return Ok(ApiResponse<AttendanceDto>.Ok(result, msg));
        }

        [RequirePermission(Permissions.AttendanceView)]
        [HttpGet("monthly-summary")]
        public async Task<IActionResult> GetMonthlySummary(
            [FromQuery] int year,
            [FromQuery] int month,
            [FromQuery] int? departmentId,
            [FromQuery] PagedQuery query,
            CancellationToken ct)
        {
            var result = await _service.GetMonthlySummaryAsync(year, month, departmentId, query, ct);
            return Ok(ApiResponse<PagedResult<MonthlyAttendanceSummaryDto>>.Ok(result));
        }

        [RequirePermission(Permissions.AttendanceView)]
        [HttpGet("daily-summary")]
        public async Task<IActionResult> GetDailySummary(
            [FromQuery] DateTime? date,
            [FromQuery] int? departmentId,
            CancellationToken ct)
        {
            var targetDate = (date ?? DateTime.UtcNow).Date;
            var result = await _service.GetDailySummaryAsync(targetDate, departmentId, ct);
            return Ok(ApiResponse<DailyAttendanceSummaryDto>.Ok(result));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPost("mark-holidays")]
        public async Task<IActionResult> MarkHolidays([FromBody] MarkHolidaysRequestDto dto, CancellationToken ct)
        {
            var result = await _service.MarkHolidaysAsync(dto, ct);
            return Ok(ApiResponse<MarkHolidaysResultDto>.Ok(result, "Holidays and weekends marked."));
        }
    }
}
