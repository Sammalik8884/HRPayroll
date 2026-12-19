using Application.Common;
using Application.DTOs.Employees;
using Application.DTOs.System;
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
    public class EmployeeImportExportController : ControllerBase
    {
        private readonly IEmployeeImportExportService _service;
        public EmployeeImportExportController(IEmployeeImportExportService service) => _service = service;

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("export")]
        public async Task<IActionResult> ExportExcel([FromQuery] EmployeeQuery query, CancellationToken ct)
        {
            var bytes = await _service.ExportExcelAsync(query, ct);
            return File(
                bytes,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                $"employees-{DateTime.UtcNow:yyyyMMdd}.xlsx");
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [HttpGet("import/template")]
        public async Task<IActionResult> DownloadTemplate(CancellationToken ct)
        {
            var bytes = await _service.DownloadTemplateAsync(ct);
            return File(
                bytes,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "employee-import-template.xlsx");
        }

        [RequirePermission(Permissions.EmployeesManage)]
        [RequestSizeLimit(6 * 1024 * 1024)]
        [HttpPost("import")]
        public async Task<IActionResult> ImportExcel(
            IFormFile file,
            [FromQuery] bool dryRun = false,
            CancellationToken ct = default)
        {
            var result = await _service.ImportExcelAsync(file, dryRun, ct);
            return Ok(ApiResponse<EmployeeImportResultDto>.Ok(
                result,
                dryRun ? "Validation completed." : $"Imported {result.CreatedCount} employee(s)."));
        }
    }
}
