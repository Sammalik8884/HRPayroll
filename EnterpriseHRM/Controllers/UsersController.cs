using Application.Common;
using Application.DTOs.Users;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.UsersManage)]
    [Route("api/users")]
    public class UsersController : ControllerBase
    {
        private readonly IUserAdminService _service;

        public UsersController(IUserAdminService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] UserQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<UserDto>>.Ok(result));
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateUserDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return Ok(ApiResponse<UserDto>.Ok(created, "User created"));
        }

        [HttpPut("{id:int}/roles")]
        public async Task<IActionResult> UpdateRoles(int id, [FromBody] UpdateUserRolesDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateRolesAsync(id, dto, ct);
            return Ok(ApiResponse<UserDto>.Ok(updated, "Roles updated"));
        }

        [HttpPost("{id:int}/suspend")]
        public async Task<IActionResult> Suspend(int id, CancellationToken ct)
        {
            await _service.SuspendAsync(id, ct);
            return Ok(ApiResponse.OkNoData("User suspended"));
        }

        [HttpPost("{id:int}/activate")]
        public async Task<IActionResult> Activate(int id, CancellationToken ct)
        {
            await _service.ActivateAsync(id, ct);
            return Ok(ApiResponse.OkNoData("User activated"));
        }

        [HttpPost("{id:int}/reset-password")]
        public async Task<IActionResult> ResetPassword(int id, [FromBody] ResetPasswordDto dto, CancellationToken ct)
        {
            await _service.ResetPasswordAsync(id, dto, ct);
            return Ok(ApiResponse.OkNoData("Password reset"));
        }

        [HttpPut("{id:int}/employee")]
        public async Task<IActionResult> LinkEmployee(int id, [FromBody] LinkEmployeeDto dto, CancellationToken ct)
        {
            var updated = await _service.LinkEmployeeAsync(id, dto, ct);
            return Ok(ApiResponse<UserDto>.Ok(updated, "Employee link updated"));
        }
    }
}
