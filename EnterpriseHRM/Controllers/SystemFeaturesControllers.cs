using Application.Common;
using Application.DTOs.System;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.AuditView)]
    [Route("api/audit-logs")]
    public class AuditLogsController : ControllerBase
    {
        private readonly IAuditLogService _service;
        public AuditLogsController(IAuditLogService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] AuditLogQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<AuditLogDto>>.Ok(await _service.GetPagedAsync(query, ct)));

        [HttpGet("entities")]
        public async Task<IActionResult> GetEntityNames(CancellationToken ct) =>
            Ok(ApiResponse<List<string>>.Ok(await _service.GetEntityNamesAsync(ct)));
    }

    [ApiController]
    [Authorize]
    [Route("api/notifications")]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationCenterService _service;
        public NotificationsController(INotificationCenterService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetMyPaged(
            [FromQuery] bool unreadOnly,
            [FromQuery] PagedQuery query,
            CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<NotificationDto>>.Ok(await _service.GetMyPagedAsync(unreadOnly, query, ct)));

        [HttpGet("unread-count")]
        public async Task<IActionResult> GetUnreadCount(CancellationToken ct) =>
            Ok(ApiResponse<int>.Ok(await _service.GetUnreadCountAsync(ct)));

        [HttpPost("{id:int}/read")]
        public async Task<IActionResult> MarkRead(int id, CancellationToken ct)
        {
            await _service.MarkReadAsync(id, ct);
            return Ok(ApiResponse.Ok("Notification marked read."));
        }

        [HttpPost("read-all")]
        public async Task<IActionResult> MarkAllRead(CancellationToken ct)
        {
            await _service.MarkAllReadAsync(ct);
            return Ok(ApiResponse.Ok("All notifications marked read."));
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Notification deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.EmployeesView)]
    [Route("api/dashboard")]
    public class DashboardController : ControllerBase
    {
        private readonly IDashboardService _service;
        public DashboardController(IDashboardService service) => _service = service;

        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary(CancellationToken ct) =>
            Ok(ApiResponse<DashboardSummaryDto>.Ok(await _service.GetSummaryAsync(ct)));

        [HttpGet("trends")]
        public async Task<IActionResult> GetTrends(CancellationToken ct) =>
            Ok(ApiResponse<DashboardTrendsDto>.Ok(await _service.GetTrendsAsync(ct)));
    }

    [ApiController]
    [Authorize]
    [Route("api/search")]
    public class SearchController : ControllerBase
    {
        private readonly ISearchService _service;
        public SearchController(ISearchService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> Search([FromQuery] string? q, CancellationToken ct) =>
            Ok(ApiResponse<List<SearchResultDto>>.Ok(await _service.SearchAsync(q ?? string.Empty, ct)));
    }
}
