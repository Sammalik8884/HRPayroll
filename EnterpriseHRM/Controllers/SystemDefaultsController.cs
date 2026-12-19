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
    [Route("api/system-defaults")]
    public class SystemDefaultsController : ControllerBase
    {
        private readonly ISystemDefaultService _service;

        public SystemDefaultsController(ISystemDefaultService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var items = await _service.GetAllAsync(ct);
            return Ok(ApiResponse<List<SystemDefaultDto>>.Ok(items));
        }

        [RequirePermission(Permissions.SettingsManage)]
        [HttpPut]
        public async Task<IActionResult> BulkUpsert([FromBody] BulkUpdateSystemDefaultsDto dto, CancellationToken ct)
        {
            var items = await _service.BulkUpsertAsync(dto, ct);
            return Ok(ApiResponse<List<SystemDefaultDto>>.Ok(items, "System defaults updated"));
        }
    }
}
