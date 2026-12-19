using Application.Common;
using Application.DTOs.Roles;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.RolesManage)]
    [Route("api/roles")]
    public class RolesController : ControllerBase
    {
        private readonly IRoleAdminService _service;

        public RolesController(IRoleAdminService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var roles = await _service.GetAllAsync(ct);
            return Ok(ApiResponse<List<RoleDto>>.Ok(roles));
        }

        [HttpGet("permissions-catalog")]
        public async Task<IActionResult> GetCatalog()
        {
            var catalog = await _service.GetPermissionsCatalogAsync();
            return Ok(ApiResponse<List<PermissionGroupDto>>.Ok(catalog));
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateRoleDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return Ok(ApiResponse<RoleDto>.Ok(created, "Role created"));
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateRoleDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<RoleDto>.Ok(updated, "Role updated"));
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return Ok(ApiResponse.OkNoData("Role deleted"));
        }

        [HttpPut("{id:int}/permissions")]
        public async Task<IActionResult> SetPermissions(int id, [FromBody] SetRolePermissionsDto dto, CancellationToken ct)
        {
            var updated = await _service.SetPermissionsAsync(id, dto, ct);
            return Ok(ApiResponse<RoleDto>.Ok(updated, "Permissions updated"));
        }
    }
}
