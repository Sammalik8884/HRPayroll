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
    [Route("api/employees/{employeeId:int}/references")]
    public class EmployeeReferencesController : ControllerBase
    {
        private readonly IEmployeeReferenceService _service;

        public EmployeeReferencesController(IEmployeeReferenceService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet]
        public async Task<IActionResult> GetAll(int employeeId, CancellationToken ct)
        {
            var items = await _service.GetByEmployeeAsync(employeeId, ct);
            return Ok(ApiResponse<List<EmployeeReferenceDto>>.Ok(items));
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [HttpPost]
        public async Task<IActionResult> Create(int employeeId, [FromBody] SaveEmployeeReferenceDto dto, CancellationToken ct)
        {
            var created = await _service.CreateAsync(employeeId, dto, ct);
            return Ok(ApiResponse<EmployeeReferenceDto>.Ok(created, "Reference added"));
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [HttpPut("{refId:int}")]
        public async Task<IActionResult> Update(int employeeId, int refId, [FromBody] SaveEmployeeReferenceDto dto, CancellationToken ct)
        {
            var updated = await _service.UpdateAsync(employeeId, refId, dto, ct);
            return Ok(ApiResponse<EmployeeReferenceDto>.Ok(updated, "Reference updated"));
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [HttpDelete("{refId:int}")]
        public async Task<IActionResult> Delete(int employeeId, int refId, CancellationToken ct)
        {
            await _service.DeleteAsync(employeeId, refId, ct);
            return Ok(ApiResponse.OkNoData("Reference deleted"));
        }
    }
}
