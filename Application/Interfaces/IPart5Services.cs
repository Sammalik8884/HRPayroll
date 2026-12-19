using Application.Common;
using Application.DTOs.Employees;
using Application.DTOs.System;
using Application.Reports;
using Microsoft.AspNetCore.Http;

namespace Application.Interfaces
{
    public interface IReportService
    {
        IReadOnlyList<ReportDefinition> Catalog { get; }
        Task<IReadOnlyList<ReportDefinition>> GetAccessibleCatalogAsync(CancellationToken ct = default);
        Task<ReportTable> BuildAsync(string key, ReportParameters parameters, CancellationToken ct = default);
        Task<ReportPreviewDto> PreviewAsync(string key, ReportParameters parameters, CancellationToken ct = default);
    }

    public interface IReportExporter
    {
        byte[] ExportExcel(ReportTable table);
        byte[] ExportPdf(ReportTable table, string companyName, string? companyAddress);
    }

    public interface IAuditLogService
    {
        Task<PagedResult<AuditLogDto>> GetPagedAsync(AuditLogQuery query, CancellationToken ct = default);
        Task<List<string>> GetEntityNamesAsync(CancellationToken ct = default);
    }

    public interface INotificationCenterService
    {
        Task<PagedResult<NotificationDto>> GetMyPagedAsync(bool unreadOnly, PagedQuery query, CancellationToken ct = default);
        Task<int> GetUnreadCountAsync(CancellationToken ct = default);
        Task MarkReadAsync(int id, CancellationToken ct = default);
        Task MarkAllReadAsync(CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }

    public interface IDashboardService
    {
        Task<DashboardSummaryDto> GetSummaryAsync(CancellationToken ct = default);
        Task<DashboardTrendsDto> GetTrendsAsync(CancellationToken ct = default);
    }

    public interface ISearchService
    {
        Task<List<SearchResultDto>> SearchAsync(string query, CancellationToken ct = default);
    }

    public interface IEmployeeImportExportService
    {
        Task<byte[]> ExportExcelAsync(EmployeeQuery query, CancellationToken ct = default);
        Task<byte[]> DownloadTemplateAsync(CancellationToken ct = default);
        Task<EmployeeImportResultDto> ImportExcelAsync(IFormFile file, bool dryRun, CancellationToken ct = default);
    }

    public interface ISampleDataSeeder
    {
        Task<SampleSeedResultDto> SeedAsync(CancellationToken ct = default);
    }
}
