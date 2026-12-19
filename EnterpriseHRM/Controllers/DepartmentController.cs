using Application.Common;
using Application.DTOs.Department;
using Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/departments")]
    public class DepartmentController : ControllerBase
    {
        private readonly IDepartmentService _departmentService;
        public DepartmentController(IDepartmentService departmentService)
        {
            _departmentService = departmentService;
        }
        [HttpGet]
        public async Task<IActionResult> GetAllDepartments()
        {
            var departments = await _departmentService.GetAllAsync();
            return Ok(ApiResponse<List<DepartmentDto>>.Ok(departments ?? new List<DepartmentDto>()));
        }
        [HttpGet("{id}")]
        public async Task<IActionResult> GetDepartmentById(int id)
        {
            var department = await _departmentService.GetByIdAsync(id);
            if (department == null)
            {
                return NotFound();
            }
            return Ok(ApiResponse<DepartmentDto>.Ok(department));
        }
        [HttpPost]
        public async Task<IActionResult> CreateDepartment([FromBody] CreateDepartmentDto departmentDto)
        {
            var createdDepartment = await _departmentService.CreateDepartmentAsync(departmentDto);
            return CreatedAtAction(nameof(GetDepartmentById), new { id = createdDepartment.Id }, ApiResponse<DepartmentDto>.Ok(createdDepartment));
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateDepartment(int id, [FromBody] UpdateDepartmentDto departmentDto)
        {
            var updatedDepartment = await _departmentService.UpdateDepartmentAsync(id, departmentDto);
            if (updatedDepartment == null)
            {
                return NotFound();
            }
            return Ok(ApiResponse<DepartmentDto>.Ok(updatedDepartment));
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDepartment(int id)
        {
            try
            {
                await _departmentService.DeleteAsync(id);
                return Ok(ApiResponse.OkNoData("Department deleted successfully."));
            }
            catch (Exception ex)
            {
                return Ok(ApiResponse.Fail( ex.Message));
            }
        }
    }
}
