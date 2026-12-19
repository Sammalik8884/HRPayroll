using Application.Common;
using Application.DTOs.Leave;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/grade-leaves")]
    public class GradeLeavesController : ControllerBase
    {
        private readonly IGradeLeaveService _service;

        public GradeLeavesController(IGradeLeaveService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.LeaveView)]
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? gradeId, CancellationToken ct)
        {
            var list = await _service.GetAllAsync(gradeId, ct);
            return Ok(ApiResponse<List<GradeLeaveDto>>.Ok(list));
        }

        [RequirePermission(Permissions.LeaveManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveGradeLeaveDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return Ok(ApiResponse<GradeLeaveDto>.Ok(created, "Grade leave quota saved."));
        }

        [RequirePermission(Permissions.LeaveManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveGradeLeaveDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<GradeLeaveDto>.Ok(updated, "Grade leave quota updated."));
        }

        [RequirePermission(Permissions.LeaveManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Grade leave quota deleted."));
        }
    }

    [ApiController]
    [Authorize]
    [Route("api/leaves")]
    public class LeavesController : ControllerBase
    {
        private readonly ILeaveService _service;

        public LeavesController(ILeaveService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.LeaveView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] LeaveQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<EmployeeLeaveDto>>.Ok(result));
        }

        [RequirePermission(Permissions.LeaveApply)]
        [HttpGet("my")]
        public async Task<IActionResult> GetMy([FromQuery] LeaveQuery query, CancellationToken ct)
        {
            var result = await _service.GetMyLeavesAsync(query, ct);
            return Ok(ApiResponse<PagedResult<EmployeeLeaveDto>>.Ok(result));
        }

        [RequirePermission(Permissions.LeaveApprove)]
        [HttpGet("pending-approvals")]
        public async Task<IActionResult> GetPendingApprovals([FromQuery] LeaveQuery query, CancellationToken ct)
        {
            var result = await _service.GetPendingApprovalsAsync(query, ct);
            return Ok(ApiResponse<PagedResult<EmployeeLeaveDto>>.Ok(result));
        }

        [RequirePermission(Permissions.LeaveView)]
        [HttpGet("balance/{employeeId:int}")]
        public async Task<IActionResult> GetBalance(int employeeId, [FromQuery] int? year, CancellationToken ct)
        {
            var result = await _service.GetBalanceAsync(employeeId, year, ct);
            return Ok(ApiResponse<LeaveBalanceResponseDto>.Ok(result));
        }

        [RequirePermission(Permissions.LeaveApply)]
        [HttpGet("my-balance")]
        public async Task<IActionResult> GetMyBalance([FromQuery] int? year, CancellationToken ct)
        {
            var result = await _service.GetMyBalanceAsync(year, ct);
            return Ok(ApiResponse<LeaveBalanceResponseDto>.Ok(result));
        }

        [RequirePermission(Permissions.LeaveApply)]
        [HttpPost]
        public async Task<IActionResult> Apply([FromBody] ApplyLeaveDto dto, CancellationToken ct)
        {
            var created = await _service.ApplyAsync(dto, ct);
            return Ok(ApiResponse<EmployeeLeaveDto>.Ok(created, "Leave request submitted."));
        }

        [RequirePermission(Permissions.LeaveApprove)]
        [HttpPost("{id:int}/approve")]
        public async Task<IActionResult> Approve(int id, CancellationToken ct)
        {
            var result = await _service.ApproveAsync(id, ct);
            return Ok(ApiResponse<EmployeeLeaveDto>.Ok(result, "Leave request approved."));
        }

        [RequirePermission(Permissions.LeaveApprove)]
        [HttpPost("{id:int}/reject")]
        public async Task<IActionResult> Reject(int id, [FromBody] LeaveActionDto? dto, CancellationToken ct)
        {
            var result = await _service.RejectAsync(id, dto ?? new LeaveActionDto(), ct);
            return Ok(ApiResponse<EmployeeLeaveDto>.Ok(result, "Leave request rejected."));
        }

        [RequirePermission(Permissions.LeaveApply)]
        [HttpPost("{id:int}/cancel")]
        public async Task<IActionResult> Cancel(int id, CancellationToken ct)
        {
            var result = await _service.CancelAsync(id, ct);
            return Ok(ApiResponse<EmployeeLeaveDto>.Ok(result, "Leave request cancelled."));
        }
    }

    [ApiController]
    [Authorize]
    [Route("api/leave-forwards")]
    public class LeaveForwardsController : ControllerBase
    {
        private readonly ILeaveForwardService _service;

        public LeaveForwardsController(ILeaveForwardService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.LeaveView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged(
            [FromQuery] int? year,
            [FromQuery] int? employeeId,
            [FromQuery] PagedQuery query,
            CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(year, employeeId, query, ct);
            return Ok(ApiResponse<PagedResult<LeaveForwardDto>>.Ok(result));
        }

        [RequirePermission(Permissions.LeaveManage)]
        [HttpPost("carry-forward")]
        public async Task<IActionResult> RunCarryForward([FromBody] CarryForwardRequestDto dto, CancellationToken ct)
        {
            var result = await _service.RunCarryForwardAsync(dto, ct);
            return Ok(ApiResponse<CarryForwardResultDto>.Ok(result, "Year-end carry forward completed."));
        }
    }

    [ApiController]
    [Authorize]
    [Route("api/leave-encashments")]
    public class LeaveEncashmentsController : ControllerBase
    {
        private readonly ILeaveEncashService _service;

        public LeaveEncashmentsController(ILeaveEncashService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.LeaveView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged(
            [FromQuery] int? employeeId,
            [FromQuery] PagedQuery query,
            CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(employeeId, query, ct);
            return Ok(ApiResponse<PagedResult<LeaveEncashDto>>.Ok(result));
        }

        [RequirePermission(Permissions.LeaveManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateLeaveEncashDto dto, CancellationToken ct)
        {
            var result = await _service.CreateAsync(dto, ct);
            return Ok(ApiResponse<LeaveEncashDto>.Ok(result, "Leave encashment created."));
        }
    }
}
