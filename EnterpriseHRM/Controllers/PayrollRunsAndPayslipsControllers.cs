using Application.Common;
using Application.DTOs.Payroll;
using Application.Interfaces;
using Application.Security;
using HRPayroll.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/payroll-runs")]
    public class PayrollRunsController : ControllerBase
    {
        private readonly IPayrollRunService _runs;
        private readonly IPayslipService _payslips;

        public PayrollRunsController(IPayrollRunService runs, IPayslipService payslips)
        {
            _runs = runs;
            _payslips = payslips;
        }

        [RequirePermission(Permissions.PayrollView)]
        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] PayrollRunQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<PayrollRunDto>>.Ok(await _runs.GetPagedAsync(query, ct)));

        [RequirePermission(Permissions.PayrollView)]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
            Ok(ApiResponse<PayrollRunDto>.Ok(await _runs.GetByIdAsync(id, ct)));

        [RequirePermission(Permissions.PayrollView)]
        [HttpGet("{id:int}/details")]
        public async Task<IActionResult> GetDetails(int id, [FromQuery] PayrollRunDetailsQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<PayrollDetailRowDto>>.Ok(await _runs.GetDetailsPagedAsync(id, query, ct)));

        [RequirePermission(Permissions.PayrollRun)]
        [HttpPost]
        public async Task<IActionResult> CreateProvisional([FromBody] CreatePayrollRunDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayrollRunDto>.Ok(await _runs.CreateProvisionalAsync(dto, ct), "Provisional payroll run processed."));

        [RequirePermission(Permissions.PayrollFinalize)]
        [HttpPost("{id:int}/finalize")]
        public async Task<IActionResult> FinalizeRun(int id, CancellationToken ct) =>
            Ok(ApiResponse<PayrollRunDto>.Ok(await _runs.FinalizeAsync(id, ct), "Payroll run finalized."));

        [RequirePermission(Permissions.PayrollRun)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteProvisional(int id, CancellationToken ct)
        {
            await _runs.DeleteProvisionalAsync(id, ct);
            return Ok(ApiResponse.Ok("Provisional payroll run deleted."));
        }

        [RequirePermission(Permissions.PayrollView)]
        [HttpGet("{id:int}/payslips/zip")]
        public async Task<IActionResult> DownloadAllZip(int id, CancellationToken ct)
        {
            var (bytes, fileName) = await _payslips.DownloadRunZipAsync(id, ct);
            return File(bytes, "application/zip", fileName);
        }

        [RequirePermission(Permissions.PayrollView)]
        [HttpPost("/api/payroll/simulate")]
        public async Task<IActionResult> Simulate([FromBody] SimulatePayrollDto dto, CancellationToken ct) =>
            Ok(ApiResponse<PayslipDto>.Ok(await _runs.SimulateAsync(dto, ct)));
    }

    [ApiController]
    [Authorize]
    [Route("api/payslips")]
    public class PayslipsController : ControllerBase
    {
        private readonly IPayslipService _service;
        public PayslipsController(IPayslipService service) => _service = service;

        [HttpGet("{detailId:int}")]
        public async Task<IActionResult> GetPayslip(int detailId, CancellationToken ct) =>
            Ok(ApiResponse<PayslipDto>.Ok(await _service.GetPayslipAsync(detailId, ct)));

        [HttpGet("{detailId:int}/pdf")]
        public async Task<IActionResult> DownloadPdf(int detailId, CancellationToken ct)
        {
            var (bytes, fileName) = await _service.DownloadPdfAsync(detailId, ct);
            return File(bytes, "application/pdf", fileName);
        }

        [RequirePermission(Permissions.PayslipsView)]
        [HttpGet("my")]
        public async Task<IActionResult> GetMyPayslips([FromQuery] int? year, CancellationToken ct) =>
            Ok(ApiResponse<List<MyPayslipItemDto>>.Ok(await _service.GetMyPayslipsAsync(year, ct)));
    }

    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.SettlementManage)]
    [Route("api/settlements")]
    public class SettlementsController : ControllerBase
    {
        private readonly ISettlementService _service;
        public SettlementsController(ISettlementService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetPaged([FromQuery] SettlementQuery query, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<SettlementDto>>.Ok(await _service.GetPagedAsync(query, ct)));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
            Ok(ApiResponse<SettlementDto>.Ok(await _service.GetByIdAsync(id, ct)));

        [HttpPost("calculate")]
        public async Task<IActionResult> Calculate([FromBody] CalculateSettlementDto dto, CancellationToken ct) =>
            Ok(ApiResponse<SettlementPreviewDto>.Ok(await _service.CalculatePreviewAsync(dto, ct)));

        [HttpPost]
        public async Task<IActionResult> CreateDraft([FromBody] CalculateSettlementDto dto, CancellationToken ct) =>
            Ok(ApiResponse<SettlementDto>.Ok(await _service.CreateDraftAsync(dto, ct), "Settlement draft saved."));

        [HttpPost("{id:int}/finalize")]
        public async Task<IActionResult> FinalizeSettlement(int id, CancellationToken ct) =>
            Ok(ApiResponse<SettlementDto>.Ok(await _service.FinalizeAsync(id, ct), "Settlement finalized."));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteDraft(int id, CancellationToken ct)
        {
            await _service.DeleteDraftAsync(id, ct);
            return Ok(ApiResponse.Ok("Settlement draft deleted."));
        }

        [HttpGet("{id:int}/pdf")]
        public async Task<IActionResult> DownloadPdf(int id, CancellationToken ct)
        {
            var (bytes, fileName) = await _service.DownloadPdfAsync(id, ct);
            return File(bytes, "application/pdf", fileName);
        }
    }
}
