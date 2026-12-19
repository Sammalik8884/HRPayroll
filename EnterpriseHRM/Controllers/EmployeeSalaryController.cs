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
    [Route("api/employees/{employeeId:int}/salary")]
    public class EmployeeSalaryController : ControllerBase
    {
        private readonly ISalaryIncrementService _service;

        public EmployeeSalaryController(ISalaryIncrementService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("history")]
        public async Task<IActionResult> GetHistory(int employeeId, CancellationToken ct)
        {
            var items = await _service.GetHistoryAsync(employeeId, ct);
            return Ok(ApiResponse<List<SalaryIncrementDto>>.Ok(items));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("current")]
        public async Task<IActionResult> GetCurrent(int employeeId, CancellationToken ct)
        {
            var item = await _service.GetCurrentSalaryAsync(employeeId, ct);
            return Ok(ApiResponse<CurrentSalaryDto>.Ok(item));
        }

        [RequirePermission(Permissions.SalaryManage)]
        [HttpPost("increment")]
        public async Task<IActionResult> CreateIncrement(int employeeId, [FromBody] CreateSalaryIncrementDto dto, CancellationToken ct)
        {
            var created = await _service.CreateIncrementAsync(employeeId, dto, ct);
            return Ok(ApiResponse<SalaryIncrementDto>.Ok(created, "Salary increment recorded"));
        }
    }
}
