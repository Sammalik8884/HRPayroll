using Application.Common;
using Application.DTOs.EmployeeStatus;
using Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/employeestatus")]
    public class EmployeeStatusController : ControllerBase
    {
       private readonly IEmployeeStatusService _employeeStatusService;
        public EmployeeStatusController(IEmployeeStatusService employeeStatusService)
        {
            _employeeStatusService = employeeStatusService;
        }
        [HttpGet]
        public async Task<IActionResult> GetAllEmployeeStatuses(CancellationToken ct = default)
        {
            var employeeStatuses = await _employeeStatusService.GetAllEmployeeStatusesAsync(ct);
            return Ok(ApiResponse<List<EmployeeStatusDto>>.Ok(employeeStatuses));
        }
        [HttpGet("{id}")]
        public async Task<IActionResult> GetEmployeeStatusById(int id, CancellationToken ct = default)
        {
            var employeeStatus = await _employeeStatusService.GetEmployeeStatusByIdAsync(id, ct);
            return Ok(ApiResponse<EmployeeStatusDto>.Ok(employeeStatus));
        }
        [HttpPost]
        public async Task<IActionResult> CreateEmployeeStatus([FromBody] CreateEmployeeStatusDto employeeStatusCreateDto, CancellationToken ct = default)
        {
            var createdEmployeeStatus = await _employeeStatusService.CreateEmployeeStatusAsync(employeeStatusCreateDto, ct);
            return CreatedAtAction(nameof(GetEmployeeStatusById), new { id = createdEmployeeStatus.Id },ApiResponse<EmployeeStatusDto>.Ok(createdEmployeeStatus));
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateEmployeeStatus(int id, [FromBody] UpdateEmployeeStatusDto employeeStatusUpdateDto, CancellationToken ct = default)
        {
            var updatedEmployeeStatus = await _employeeStatusService.UpdateEmployeeStatusAsync(id, employeeStatusUpdateDto, ct);
            return Ok(ApiResponse<EmployeeStatusDto>.Ok(updatedEmployeeStatus));
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEmployeeStatus(int id, CancellationToken ct = default)
        {
            try
            {
                await _employeeStatusService.DeleteAsync(id, ct);
                return Ok(ApiResponse.OkNoData("EmployeeStatus Deleted Successfully"));
            }
            catch (Exception ex) {
            
            return Ok(ApiResponse.Fail( ex.Message));
            }

        }
    }
}
