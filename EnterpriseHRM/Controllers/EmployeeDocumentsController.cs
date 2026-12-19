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
    [Route("api/employees/{employeeId:int}/documents")]
    public class EmployeeDocumentsController : ControllerBase
    {
        private readonly IEmployeeDocumentService _service;

        public EmployeeDocumentsController(IEmployeeDocumentService service)
        {
            _service = service;
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet]
        public async Task<IActionResult> GetAll(int employeeId, CancellationToken ct)
        {
            var docs = await _service.GetByEmployeeAsync(employeeId, ct);
            return Ok(ApiResponse<List<EmployeeDocumentDto>>.Ok(docs));
        }

        [RequirePermission(Permissions.DocumentsManage)]
        [HttpPost]
        public async Task<IActionResult> Upload(
            int employeeId,
            IFormFile file,
            [FromForm] string documentType,
            [FromForm] DateTime? expiryDate,
            [FromForm] string? notes,
            CancellationToken ct)
        {
            var created = await _service.UploadAsync(employeeId, file, documentType, expiryDate, notes, ct);
            return Ok(ApiResponse<EmployeeDocumentDto>.Ok(created, "Document uploaded"));
        }

        [RequirePermission(Permissions.EmployeesView)]
        [HttpGet("{docId:int}/download")]
        public async Task<IActionResult> Download(int employeeId, int docId, CancellationToken ct)
        {
            var (stream, contentType, fileName) = await _service.DownloadAsync(employeeId, docId, ct);
            return File(stream, contentType, fileName);
        }

        [RequirePermission(Permissions.DocumentsManage)]
        [HttpDelete("{docId:int}")]
        public async Task<IActionResult> Delete(int employeeId, int docId, CancellationToken ct)
        {
            await _service.DeleteAsync(employeeId, docId, ct);
            return Ok(ApiResponse.OkNoData("Document deleted"));
        }
    }
}
