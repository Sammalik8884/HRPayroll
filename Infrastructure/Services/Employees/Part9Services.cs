using Application.DTOs.Employees;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Employees
{
    public class EmployeeDocumentService : IEmployeeDocumentService
    {
        private readonly HRPayrollDbContext _db;
        private readonly IFileStorageService _storage;

        private static readonly HashSet<string> _allowedExts = new(StringComparer.OrdinalIgnoreCase)
        {
            ".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"
        };

        public EmployeeDocumentService(HRPayrollDbContext db, IFileStorageService storage)
        {
            _db = db;
            _storage = storage;
        }

        public async Task<List<EmployeeDocumentDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException("Employee", employeeId);

            return await _db.EmployeeDocuments.AsNoTracking()
                .Where(d => d.EmployeeId == employeeId)
                .OrderByDescending(d => d.CreatedAt)
                .Select(d => new EmployeeDocumentDto
                {
                    Id = d.Id,
                    EmployeeId = d.EmployeeId,
                    DocumentType = d.DocumentType,
                    FileName = d.FileName,
                    ContentType = d.ContentType,
                    SizeBytes = d.SizeBytes,
                    ExpiryDate = d.ExpiryDate,
                    Notes = d.Notes,
                    CreatedAt = d.CreatedAt
                })
                .ToListAsync(ct);
        }

        public async Task<EmployeeDocumentDto> UploadAsync(
            int employeeId,
            IFormFile file,
            string documentType,
            DateTime? expiryDate,
            string? notes,
            CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException("Employee", employeeId);

            if (file == null || file.Length == 0)
                throw new DomainException("File cannot be empty.");
            if (file.Length > 10 * 1024 * 1024)
                throw new DomainException("Document must be 10 MB or smaller.");

            var ext = Path.GetExtension(file.FileName);
            if (!_allowedExts.Contains(ext))
                throw new DomainException("Allowed formats: .pdf, .jpg, .jpeg, .png, .doc, .docx.");

            var contentType = ext.ToLowerInvariant() switch
            {
                ".pdf" => "application/pdf",
                ".png" => "image/png",
                ".jpg" or ".jpeg" => "image/jpeg",
                ".doc" => "application/msword",
                ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                _ => "application/octet-stream"
            };

            await using var stream = file.OpenReadStream();
            var storedPath = await _storage.SaveAsync(stream, file.FileName, $"employees/{employeeId}/docs", ct);

            var doc = new EmployeeDocument
            {
                EmployeeId = employeeId,
                DocumentType = string.IsNullOrWhiteSpace(documentType) ? "Other" : documentType.Trim(),
                FileName = Path.GetFileName(file.FileName),
                StoredPath = storedPath,
                ContentType = contentType,
                SizeBytes = file.Length,
                ExpiryDate = expiryDate?.Date,
                Notes = notes?.Trim()
            };

            await _db.EmployeeDocuments.AddAsync(doc, ct);
            await _db.SaveChangesAsync(ct);

            return new EmployeeDocumentDto
            {
                Id = doc.Id,
                EmployeeId = doc.EmployeeId,
                DocumentType = doc.DocumentType,
                FileName = doc.FileName,
                ContentType = doc.ContentType,
                SizeBytes = doc.SizeBytes,
                ExpiryDate = doc.ExpiryDate,
                Notes = doc.Notes,
                CreatedAt = doc.CreatedAt
            };
        }

        public async Task<(Stream Stream, string ContentType, string FileName)> DownloadAsync(
            int employeeId,
            int docId,
            CancellationToken ct = default)
        {
            var doc = await _db.EmployeeDocuments.AsNoTracking()
                .FirstOrDefaultAsync(d => d.Id == docId && d.EmployeeId == employeeId, ct)
                ?? throw new NotFoundException("EmployeeDocument", docId);

            var stream = await _storage.OpenReadAsync(doc.StoredPath, ct);
            return (stream, doc.ContentType, doc.FileName);
        }

        public async Task DeleteAsync(int employeeId, int docId, CancellationToken ct = default)
        {
            var doc = await _db.EmployeeDocuments
                .FirstOrDefaultAsync(d => d.Id == docId && d.EmployeeId == employeeId, ct)
                ?? throw new NotFoundException("EmployeeDocument", docId);

            var stored = doc.StoredPath;
            _db.EmployeeDocuments.Remove(doc);
            await _db.SaveChangesAsync(ct);
            await _storage.DeleteAsync(stored, ct);
        }
    }

    public class SalaryIncrementService : ISalaryIncrementService
    {
        private readonly HRPayrollDbContext _db;

        public SalaryIncrementService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<SalaryIncrementDto>> GetHistoryAsync(int employeeId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException("Employee", employeeId);

            return await _db.SalaryIncrements.AsNoTracking()
                .Where(s => s.EmployeeId == employeeId)
                .OrderByDescending(s => s.EffectiveDate)
                .ThenByDescending(s => s.Id)
                .Select(s => new SalaryIncrementDto
                {
                    Id = s.Id,
                    EmployeeId = s.EmployeeId,
                    EmployeeName = s.Employee.FirstName + " " + s.Employee.LastName,
                    OldBasicSalary = s.OldBasicSalary,
                    NewBasicSalary = s.NewBasicSalary,
                    EffectiveDate = s.EffectiveDate,
                    Reason = s.Reason,
                    CreatedAt = s.CreatedAt,
                    CreatedBy = s.CreatedBy
                })
                .ToListAsync(ct);
        }

        public async Task<CurrentSalaryDto> GetCurrentSalaryAsync(int employeeId, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking()
                .Where(e => e.Id == employeeId)
                .Select(e => new { e.Id, Name = e.FirstName + " " + e.LastName, e.BasicSalary })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("Employee", employeeId);

            var today = DateTime.UtcNow.Date;
            var latest = await _db.SalaryIncrements.AsNoTracking()
                .Where(s => s.EmployeeId == employeeId && s.EffectiveDate <= today)
                .OrderByDescending(s => s.EffectiveDate)
                .ThenByDescending(s => s.Id)
                .Select(s => new { s.NewBasicSalary, s.EffectiveDate })
                .FirstOrDefaultAsync(ct);

            return new CurrentSalaryDto
            {
                EmployeeId = emp.Id,
                EmployeeName = emp.Name,
                CurrentBasicSalary = latest?.NewBasicSalary ?? emp.BasicSalary,
                EffectiveDate = latest?.EffectiveDate
            };
        }

        public async Task<SalaryIncrementDto> CreateIncrementAsync(
            int employeeId,
            CreateSalaryIncrementDto dto,
            CancellationToken ct = default)
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == employeeId, ct)
                ?? throw new NotFoundException("Employee", employeeId);

            var current = await GetCurrentSalaryAsync(employeeId, ct);
            var newBasic = Math.Round(dto.NewBasicSalary, 2, MidpointRounding.AwayFromZero);

            var inc = new SalaryIncrement
            {
                EmployeeId = employeeId,
                OldBasicSalary = current.CurrentBasicSalary,
                NewBasicSalary = newBasic,
                EffectiveDate = dto.EffectiveDate.Date,
                Reason = dto.Reason?.Trim()
            };

            await _db.SalaryIncrements.AddAsync(inc, ct);
            if (dto.EffectiveDate.Date <= DateTime.UtcNow.Date)
            {
                emp.BasicSalary = newBasic;
            }

            await _db.SaveChangesAsync(ct);

            return new SalaryIncrementDto
            {
                Id = inc.Id,
                EmployeeId = emp.Id,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                OldBasicSalary = inc.OldBasicSalary,
                NewBasicSalary = inc.NewBasicSalary,
                EffectiveDate = inc.EffectiveDate,
                Reason = inc.Reason,
                CreatedAt = inc.CreatedAt,
                CreatedBy = inc.CreatedBy
            };
        }
    }

    public class EmployeeReferenceService : IEmployeeReferenceService
    {
        private readonly HRPayrollDbContext _db;

        public EmployeeReferenceService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<EmployeeReferenceDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException("Employee", employeeId);

            return await _db.EmployeeReferences.AsNoTracking()
                .Where(r => r.EmployeeId == employeeId)
                .OrderBy(r => r.Name)
                .Select(r => new EmployeeReferenceDto
                {
                    Id = r.Id,
                    EmployeeId = r.EmployeeId,
                    Name = r.Name,
                    Relationship = r.Relationship,
                    Organization = r.Organization,
                    Designation = r.Designation,
                    Phone = r.Phone,
                    Email = r.Email,
                    Notes = r.Notes
                })
                .ToListAsync(ct);
        }

        public async Task<EmployeeReferenceDto> CreateAsync(int employeeId, SaveEmployeeReferenceDto dto, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException("Employee", employeeId);

            var entity = new EmployeeReference
            {
                EmployeeId = employeeId,
                Name = dto.Name.Trim(),
                Relationship = dto.Relationship.Trim(),
                Organization = dto.Organization?.Trim(),
                Designation = dto.Designation?.Trim(),
                Phone = dto.Phone?.Trim(),
                Email = dto.Email?.Trim(),
                Notes = dto.Notes?.Trim()
            };

            await _db.EmployeeReferences.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new EmployeeReferenceDto
            {
                Id = entity.Id,
                EmployeeId = entity.EmployeeId,
                Name = entity.Name,
                Relationship = entity.Relationship,
                Organization = entity.Organization,
                Designation = entity.Designation,
                Phone = entity.Phone,
                Email = entity.Email,
                Notes = entity.Notes
            };
        }

        public async Task<EmployeeReferenceDto> UpdateAsync(int employeeId, int refId, SaveEmployeeReferenceDto dto, CancellationToken ct = default)
        {
            var entity = await _db.EmployeeReferences
                .FirstOrDefaultAsync(r => r.Id == refId && r.EmployeeId == employeeId, ct)
                ?? throw new NotFoundException("EmployeeReference", refId);

            entity.Name = dto.Name.Trim();
            entity.Relationship = dto.Relationship.Trim();
            entity.Organization = dto.Organization?.Trim();
            entity.Designation = dto.Designation?.Trim();
            entity.Phone = dto.Phone?.Trim();
            entity.Email = dto.Email?.Trim();
            entity.Notes = dto.Notes?.Trim();

            await _db.SaveChangesAsync(ct);

            return new EmployeeReferenceDto
            {
                Id = entity.Id,
                EmployeeId = entity.EmployeeId,
                Name = entity.Name,
                Relationship = entity.Relationship,
                Organization = entity.Organization,
                Designation = entity.Designation,
                Phone = entity.Phone,
                Email = entity.Email,
                Notes = entity.Notes
            };
        }

        public async Task DeleteAsync(int employeeId, int refId, CancellationToken ct = default)
        {
            var entity = await _db.EmployeeReferences
                .FirstOrDefaultAsync(r => r.Id == refId && r.EmployeeId == employeeId, ct)
                ?? throw new NotFoundException("EmployeeReference", refId);

            _db.EmployeeReferences.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }
    }
}
