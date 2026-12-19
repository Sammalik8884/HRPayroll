using Application.Common;
using Application.DTOs.Employees;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/employees")]
    public class EmployeesController : ControllerBase
    {
        private readonly IEmployeeService _service;

        public EmployeesController(IEmployeeService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] EmployeeQuery query, CancellationToken ct)
        {
            var result = await _service.GetPagedAsync(query, ct);
            return Ok(ApiResponse<PagedResult<EmployeeListDto>>.Ok(result));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var emp = await _service.GetByIdAsync(id, ct);
            return Ok(ApiResponse<EmployeeDetailsDto>.Ok(emp));
        }

        [HttpGet("me")]
        public async Task<IActionResult> GetMe(CancellationToken ct)
        {
            var emp = await _service.GetMyProfileAsync(ct);
            return Ok(ApiResponse<EmployeeDetailsDto?>.Ok(emp));
        }

        [HttpGet("lookup")]
        public async Task<IActionResult> Lookup([FromQuery] string? search, CancellationToken ct)
        {
            var items = await _service.LookupAsync(search, ct);
            return Ok(ApiResponse<List<EmployeeLookupDto>>.Ok(items));
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateEmployeeDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<EmployeeDetailsDto>.Ok(created, "Employee created"));
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateEmployeeDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(id, dto, ct);
            return Ok(ApiResponse<EmployeeDetailsDto>.Ok(updated, "Employee updated"));
        }

        [RequirePermission(Permissions.EmployeesDelete)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.SoftDeleteAsync(id, ct);
            return Ok(ApiResponse.OkNoData("Employee deleted"));
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [HttpPost("{id:int}/photo")]
        public async Task<IActionResult> UploadPhoto(int id, IFormFile file, CancellationToken ct)
        {
            await _service.UploadPhotoAsync(id, file, ct);
            return Ok(ApiResponse.OkNoData("Photo uploaded"));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("{id:int}/photo")]
        public async Task<IActionResult> GetPhoto(int id, CancellationToken ct)
        {
            var (stream, contentType) = await _service.GetPhotoAsync(id, ct);
            return File(stream, contentType);
        }

        [RequirePermission(Permissions.UsersManage)]
        [HttpPost("{id:int}/create-login")]
        public async Task<IActionResult> CreateLogin(int id, [FromBody] CreateEmployeeLoginDto dto, CancellationToken ct)
        {
            var userId = await _service.CreateLoginAsync(id, dto, ct);
            return Ok(ApiResponse<object>.Ok(new { userId }, "Login account created"));
        }
    }
}
