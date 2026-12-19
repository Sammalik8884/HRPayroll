using System.Globalization;
using Application.Common;
using Application.Interfaces;
using Application.Reports;
using Application.Security;
using HRPayroll.API.Attributes;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HRPayroll.API.Controllers
{
    [ApiController]
    [Authorize]
    [RequirePermission(Permissions.ReportsView)]
    [Route("api/reports")]
    public class ReportsController : ControllerBase
    {
        private readonly IReportService _reports;
        private readonly IReportExporter _exporter;
        private readonly HRPayrollDbContext _db;

        public ReportsController(IReportService reports, IReportExporter exporter, HRPayrollDbContext db)
        {
            _reports = reports;
            _exporter = exporter;
            _db = db;
        }

        [HttpGet("catalog")]
        public async Task<IActionResult> GetCatalog(CancellationToken ct) =>
            Ok(ApiResponse<IReadOnlyList<ReportDefinition>>.Ok(await _reports.GetAccessibleCatalogAsync(ct)));

        [HttpGet("{key}")]
        public async Task<IActionResult> Preview(string key, [FromQuery] ReportParameters parameters, CancellationToken ct) =>
            Ok(ApiResponse<ReportPreviewDto>.Ok(await _reports.PreviewAsync(key, parameters, ct)));

        [HttpGet("{key}/csv")]
        public async Task<IActionResult> DownloadCsv(string key, [FromQuery] ReportParameters parameters, CancellationToken ct)
        {
            var table = await _reports.BuildAsync(key, parameters, ct);
            var bytes = CsvReportWriter.Write(table);
            return File(bytes, "text/csv; charset=utf-8", $"{table.Key}-{DateTime.UtcNow:yyyyMMdd}.csv");
        }

        [HttpGet("{key}/xlsx")]
        public async Task<IActionResult> DownloadExcel(string key, [FromQuery] ReportParameters parameters, CancellationToken ct)
        {
            var table = await _reports.BuildAsync(key, parameters, ct);
            var bytes = _exporter.ExportExcel(table);
            return File(
                bytes,
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                $"{table.Key}-{DateTime.UtcNow.ToString("yyyyMMdd", CultureInfo.InvariantCulture)}.xlsx");
        }

        [HttpGet("{key}/pdf")]
        public async Task<IActionResult> DownloadPdf(string key, [FromQuery] ReportParameters parameters, CancellationToken ct)
        {
            var table = await _reports.BuildAsync(key, parameters, ct);
            var company = await _db.Companies.AsNoTracking().OrderBy(c => c.Id).FirstOrDefaultAsync(ct);
            var bytes = _exporter.ExportPdf(table, company?.Name ?? "Enterprise HRM", company?.Address);
            return File(bytes, "application/pdf", $"{table.Key}-{DateTime.UtcNow:yyyyMMdd}.pdf");
        }
    }
}
