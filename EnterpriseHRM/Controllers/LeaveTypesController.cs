using Application.Common;
using Application.DTOs.MasterData;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/leave-types")]
    public class LeaveTypesController : ControllerBase
    {
        private readonly ILeaveTypeService _service;

        public LeaveTypesController(ILeaveTypeService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] PagedQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<LeaveTypeDto>>.Ok(result));
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var item = await _service.GetByIdAsync(id, ct);
            return Ok(ApiResponse<LeaveTypeDto>.Ok(item));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateLeaveTypeDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<LeaveTypeDto>.Ok(created));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateLeaveTypeDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<LeaveTypeDto>.Ok(updated));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.OkNoData("Leave type deleted"));
        }
    }
}
