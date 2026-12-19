using Application.Common;
using Application.DTOs.Employees;
using Application.DTOs.Hierarchy;
using Microsoft.AspNetCore.Http;

namespace Application.Interfaces
{
    public interface IEmployeeCodeGenerator
    {
        Task<string> GenerateAsync(CancellationToken ct = default);
    }

    public interface IEmployeeService
    {
        Task<PagedResult<EmployeeListDto>> GetPagedAsync(EmployeeQuery query, CancellationToken ct = default);
        Task<EmployeeDetailsDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<EmployeeDetailsDto?> GetMyProfileAsync(CancellationToken ct = default);
        Task<List<EmployeeLookupDto>> LookupAsync(string? search, CancellationToken ct = default);
        Task<EmployeeDetailsDto> CreateAsync(CreateEmployeeDto dto, CancellationToken ct = default);
        Task<EmployeeDetailsDto> UpdateAsync(int id, UpdateEmployeeDto dto, CancellationToken ct = default);
        Task SoftDeleteAsync(int id, CancellationToken ct = default);
        Task UploadPhotoAsync(int id, IFormFile file, CancellationToken ct = default);
        Task<(Stream Stream, string ContentType)> GetPhotoAsync(int id, CancellationToken ct = default);
        Task<int> CreateLoginAsync(int id, CreateEmployeeLoginDto dto, CancellationToken ct = default);
    }

    public interface IFileStorageService
    {
        Task<string> SaveAsync(Stream stream, string fileName, string folder, CancellationToken ct = default);
        Task<Stream> OpenReadAsync(string storedPath, CancellationToken ct = default);
        Task DeleteAsync(string storedPath, CancellationToken ct = default);
        bool VerifyWritable();
    }

    public interface IEmployeeDocumentService
    {
        Task<List<EmployeeDocumentDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default);
        Task<EmployeeDocumentDto> UploadAsync(int employeeId, IFormFile file, string documentType, DateTime? expiryDate, string? notes, CancellationToken ct = default);
        Task<(Stream Stream, string ContentType, string FileName)> DownloadAsync(int employeeId, int docId, CancellationToken ct = default);
        Task DeleteAsync(int employeeId, int docId, CancellationToken ct = default);
    }

    public interface ISalaryIncrementService
    {
        Task<List<SalaryIncrementDto>> GetHistoryAsync(int employeeId, CancellationToken ct = default);
        Task<CurrentSalaryDto> GetCurrentSalaryAsync(int employeeId, CancellationToken ct = default);
        Task<SalaryIncrementDto> CreateIncrementAsync(int employeeId, CreateSalaryIncrementDto dto, CancellationToken ct = default);
    }

    public interface IEmployeeReferenceService
    {
        Task<List<EmployeeReferenceDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default);
        Task<EmployeeReferenceDto> CreateAsync(int employeeId, SaveEmployeeReferenceDto dto, CancellationToken ct = default);
        Task<EmployeeReferenceDto> UpdateAsync(int employeeId, int refId, SaveEmployeeReferenceDto dto, CancellationToken ct = default);
        Task DeleteAsync(int employeeId, int refId, CancellationToken ct = default);
    }

    public interface IHierarchyService
    {
        Task AssignManagerAsync(int employeeId, int? managerId, CancellationToken ct = default);
        Task BulkAssignAsync(BulkAssignManagerDto dto, CancellationToken ct = default);
        Task<List<OrgTreeNodeDto>> GetOrgTreeAsync(int? rootId, CancellationToken ct = default);
        Task<List<HierarchyReportItemDto>> GetDirectReportsAsync(int managerId, CancellationToken ct = default);
        Task<List<HierarchyReportItemDto>> GetAllReportsAsync(int managerId, CancellationToken ct = default);
        Task<List<ManagerChainItemDto>> GetManagersAsync(int employeeId, CancellationToken ct = default);
        Task<bool> IsManagerOfAsync(int managerId, int employeeId, CancellationToken ct = default);
        Task<HierarchyPrivilegeDto> GetPrivilegeAsync(int employeeId, CancellationToken ct = default);
        Task<HierarchyPrivilegeDto> SetPrivilegeAsync(int employeeId, UpdateHierarchyPrivilegeDto dto, CancellationToken ct = default);
        Task<bool> CanApproveAsync(int approverUserId, int employeeId, ApprovalType type, CancellationToken ct = default);
    }
}
