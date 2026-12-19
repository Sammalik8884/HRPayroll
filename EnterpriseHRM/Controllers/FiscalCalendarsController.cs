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
    [Route("api/fiscal-calendars")]
    public class FiscalCalendarsController : ControllerBase
    {
        private readonly IFiscalCalendarService _service;

        public FiscalCalendarsController(IFiscalCalendarService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] PagedQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<FiscalCalendarDto>>.Ok(result));
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var item = await _service.GetByIdAsync(id, ct);
            return Ok(ApiResponse<FiscalCalendarDto>.Ok(item));
        }

        [RequirePermission(Permissions.SettingsManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateFiscalCalendarDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<FiscalCalendarDto>.Ok(created));
        }

        [RequirePermission(Permissions.SettingsManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateFiscalCalendarDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<FiscalCalendarDto>.Ok(updated));
        }

        [RequirePermission(Permissions.SettingsManage)]
        [HttpPost("{id:int}/set-current")]
        public async Task<IActionResult> SetCurrent(int id, CancellationToken ct)
        {
            var updated = await _service.SetCurrentAsync(id, ct);
            return Ok(ApiResponse<FiscalCalendarDto>.Ok(updated, "Current fiscal calendar updated"));
        }

        [RequirePermission(Permissions.SettingsManage)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.OkNoData("Fiscal calendar deleted"));
        }
    }
}
