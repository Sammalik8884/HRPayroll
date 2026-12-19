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
    [Route("api/departments/{departmentId:int}/locations")]
    public class DepartmentLocationsController : ControllerBase
    {
        private readonly IDepartmentLocationService _service;

        public DepartmentLocationsController(IDepartmentLocationService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> Get(int departmentId, CancellationToken ct)
        {
            var items = await _service.GetByDepartmentAsync(departmentId, ct);
            return Ok(ApiResponse<List<DepartmentLocationItemDto>>.Ok(items));
        }

        [RequirePermission(Permissions.MasterDataManage)]
        [HttpPut]
        public async Task<IActionResult> Set(int departmentId, [FromBody] SetDepartmentLocationsDto dto, CancellationToken ct)
        {
            var items = await _service.SetAsync(departmentId, dto, ct);
            return Ok(ApiResponse<List<DepartmentLocationItemDto>>.Ok(items, "Department locations updated"));
        }
    }
}
