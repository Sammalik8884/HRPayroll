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
    [Route("api/ramzan-settings")]
    public class RamzanSettingsController : ControllerBase
    {
        private readonly IRamzanService _service;

        public RamzanSettingsController(IRamzanService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.AttendanceView)]
        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var list = await _service.GetAllAsync(ct);
            return Ok(ApiResponse<List<RamzanSettingDto>>.Ok(list));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SaveRamzanSettingDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return Ok(ApiResponse<RamzanSettingDto>.Ok(created, "Ramzan schedule created."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] SaveRamzanSettingDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<RamzanSettingDto>.Ok(updated, "Ramzan schedule updated."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Ramzan schedule deleted."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPost("{id:int}/shifts")]
        public async Task<IActionResult> AddShiftMap(int id, [FromBody] AddRamzanShiftMapDto dto, CancellationToken ct)
        {
            var map = await _service.AddShiftMapAsync(id, dto, ct);
            return Ok(ApiResponse<RamzanShiftMapDto>.Ok(map, "Ramzan shift mapping added."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpDelete("{id:int}/shifts/{mapId:int}")]
        public async Task<IActionResult> RemoveShiftMap(int id, int mapId, CancellationToken ct)
        {
            await _service.RemoveShiftMapAsync(id, mapId, ct);
            return Ok(ApiResponse.Ok("Ramzan shift mapping removed."));
        }
    }

    [ApiController]
    [Authorize]
    [Route("api/rosters")]
    public class RostersController : ControllerBase
    {
        private readonly IRosterService _service;

        public RostersController(IRosterService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.AttendanceView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] RosterQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<RosterDto>>.Ok(result));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPost]
        public async Task<IActionResult> Assign([FromBody] AssignRosterDto dto, CancellationToken ct)
        {
            var created = await _service.AssignAsync(dto, ct);
            return Ok(ApiResponse<RosterDto>.Ok(created, "Roster assigned."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpPost("generate-rotation")]
        public async Task<IActionResult> GenerateRotation([FromBody] GenerateRotationDto dto, CancellationToken ct)
        {
            var result = await _service.GenerateRotationAsync(dto, ct);
            return Ok(ApiResponse<GenerateRotationResultDto>.Ok(result, "Rotation generated."));
        }

        [RequirePermission(Permissions.AttendanceManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.Ok("Roster deleted."));
        }
    }
}
