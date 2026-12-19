using Application.Common;
using Application.DTOs.Employees;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Employees
{
    public class EmployeeService : IEmployeeService
    {
        private readonly HRPayrollDbContext _db;
        private readonly IEmployeeCodeGenerator _codeGenerator;
        private readonly IFileStorageService _storage;
        private readonly IPasswordHasher _hasher;
        private readonly ICurrentUserService _currentUser;

        private static readonly HashSet<string> _photoExts = new(StringComparer.OrdinalIgnoreCase)
        {
            ".jpg", ".jpeg", ".png", ".webp"
        };

        public EmployeeService(
            HRPayrollDbContext db,
            IEmployeeCodeGenerator codeGenerator,
            IFileStorageService storage,
            IPasswordHasher hasher,
            ICurrentUserService currentUser)
        {
            _db = db;
            _codeGenerator = codeGenerator;
            _storage = storage;
            _hasher = hasher;
            _currentUser = currentUser;
        }

        public async Task<PagedResult<EmployeeListDto>> GetPagedAsync(EmployeeQuery query, CancellationToken ct = default)
        {
            var q = _db.Employees.AsNoTracking();

            if (query.DepartmentId.HasValue) q = q.Where(e => e.DepartmentId == query.DepartmentId.Value);
            if (query.DesignationId.HasValue) q = q.Where(e => e.DesignationId == query.DesignationId.Value);
            if (query.GradeId.HasValue) q = q.Where(e => e.GradeId == query.GradeId.Value);
            if (query.EmployeeStatusId.HasValue) q = q.Where(e => e.EmployeeStatusId == query.EmployeeStatusId.Value);
            if (query.ShiftId.HasValue) q = q.Where(e => e.ShiftId == query.ShiftId.Value);
            if (query.IsActive.HasValue) q = q.Where(e => e.IsActive == query.IsActive.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim();
                var cleanCnicSearch = s.Replace("-", "");
                q = q.Where(e =>
                    (e.FirstName + " " + e.LastName).Contains(s) ||
                    e.EmployeeCode.Contains(s) ||
                    e.CNIC.Contains(cleanCnicSearch));
            }

            q = (query.SortBy?.ToLowerInvariant(), query.SortDesc) switch
            {
                ("code", true) => q.OrderByDescending(e => e.EmployeeCode),
                ("code", false) => q.OrderBy(e => e.EmployeeCode),
                ("joiningdate", true) => q.OrderByDescending(e => e.JoiningDate),
                ("joiningdate", false) => q.OrderBy(e => e.JoiningDate),
                ("salary", true) => q.OrderByDescending(e => e.BasicSalary),
                ("salary", false) => q.OrderBy(e => e.BasicSalary),
                ("name", true) => q.OrderByDescending(e => e.FirstName).ThenByDescending(e => e.LastName),
                _ => q.OrderBy(e => e.FirstName).ThenBy(e => e.LastName)
            };

            return await q.Select(e => new EmployeeListDto
            {
                Id = e.Id,
                EmployeeCode = e.EmployeeCode,
                FirstName = e.FirstName,
                LastName = e.LastName,
                FullName = e.FirstName + " " + e.LastName,
                CNIC = e.CNIC,
                DepartmentId = e.DepartmentId,
                DepartmentName = e.Department.Name,
                DesignationId = e.DesignationId,
                DesignationName = e.Designation.Name,
                GradeId = e.GradeId,
                GradeName = e.Grade.Name,
                EmployeeStatusId = e.EmployeeStatusId,
                EmployeeStatusName = e.EmployeeStatus.Name,
                JoiningDate = e.JoiningDate,
                BasicSalary = e.BasicSalary,
                IsActive = e.IsActive,
                HasPhoto = !string.IsNullOrEmpty(e.PhotoPath),
                ReportingManagerId = e.ReportingManagerId,
                ReportingManagerName = e.ReportingManager != null
                    ? e.ReportingManager.FirstName + " " + e.ReportingManager.LastName
                    : null
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<EmployeeDetailsDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var dto = await _db.Employees.AsNoTracking()
                .Where(e => e.Id == id)
                .Select(e => new EmployeeDetailsDto
                {
                    Id = e.Id,
                    FirstName = e.FirstName,
                    LastName = e.LastName,
                    FullName = e.FirstName + " " + e.LastName,
                    FatherName = e.FatherName,
                    DateOfBirth = e.DateOfBirth,
                    Gender = e.Gender,
                    CNIC = e.CNIC,
                    CNICExpiry = e.CNICExpiry,
                    BloodGroup = e.BloodGroup,
                    MaritalStatus = e.MaritalStatus,
                    PersonalEmail = e.PersonalEmail,
                    PersonalPhone = e.PersonalPhone,
                    PermanentAddress = e.PermanentAddress,
                    CurrentAddress = e.CurrentAddress,
                    EmergencyContactName = e.EmergencyContactName,
                    EmergencyContactPhone = e.EmergencyContactPhone,
                    EmployeeCode = e.EmployeeCode,
                    JoiningDate = e.JoiningDate,
                    ConfirmationDate = e.ConfirmationDate,
                    ResignationDate = e.ResignationDate,
                    TerminationDate = e.TerminationDate,
                    IsActive = e.IsActive,
                    DepartmentId = e.DepartmentId,
                    DepartmentName = e.Department.Name,
                    DesignationId = e.DesignationId,
                    DesignationName = e.Designation.Name,
                    GradeId = e.GradeId,
                    GradeName = e.Grade.Name,
                    ShiftId = e.ShiftId,
                    ShiftName = e.Shift != null ? e.Shift.Name : null,
                    SectionId = e.SectionId,
                    SectionName = e.Section != null ? e.Section.Name : null,
                    EmployeeStatusId = e.EmployeeStatusId,
                    EmployeeStatusName = e.EmployeeStatus.Name,
                    ReportingManagerId = e.ReportingManagerId,
                    ReportingManagerName = e.ReportingManager != null
                        ? e.ReportingManager.FirstName + " " + e.ReportingManager.LastName
                        : null,
                    BasicSalary = e.BasicSalary,
                    BankName = e.BankName,
                    BankAccountNumber = e.BankAccountNumber,
                    IBAN = e.IBAN,
                    BankBranchCode = e.BankBranchCode,
                    TaxNumber = e.TaxNumber,
                    HasPhoto = !string.IsNullOrEmpty(e.PhotoPath),
                    UserId = e.UserId
                })
                .FirstOrDefaultAsync(ct)
                ?? throw new NotFoundException("Employee", id);

            var endRef = dto.TerminationDate ?? dto.ResignationDate ?? DateTime.UtcNow.Date;
            var days = Math.Max(0, (endRef - dto.JoiningDate.Date).TotalDays);
            dto.ServiceYears = Math.Round((decimal)(days / 365.25), 2, MidpointRounding.AwayFromZero);

            return dto;
        }

        public async Task<EmployeeDetailsDto?> GetMyProfileAsync(CancellationToken ct = default)
        {
            if (!int.TryParse(_currentUser.UserId, out var userId) || userId <= 0)
                throw new UnauthorizedException("User identity is required.");

            var empId = await _db.Employees.AsNoTracking()
                .Where(e => e.UserId == userId)
                .Select(e => (int?)e.Id)
                .FirstOrDefaultAsync(ct)
                ?? await _db.Users.AsNoTracking()
                    .Where(u => u.Id == userId)
                    .Select(u => u.EmployeeId)
                    .FirstOrDefaultAsync(ct);

            if (!empId.HasValue)
                return null;

            var exists = await _db.Employees.AsNoTracking().AnyAsync(e => e.Id == empId.Value, ct);
            if (!exists)
                return null;

            return await GetByIdAsync(empId.Value, ct);
        }

        public async Task<List<EmployeeLookupDto>> LookupAsync(string? search, CancellationToken ct = default)
        {
            var q = _db.Employees.AsNoTracking().Where(e => e.IsActive);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim();
                q = q.Where(e => (e.FirstName + " " + e.LastName).Contains(s) || e.EmployeeCode.Contains(s));
            }

            return await q.OrderBy(e => e.FirstName).ThenBy(e => e.LastName)
                .Take(20)
                .Select(e => new EmployeeLookupDto
                {
                    Id = e.Id,
                    EmployeeCode = e.EmployeeCode,
                    FullName = e.FirstName + " " + e.LastName,
                    DepartmentName = e.Department.Name
                })
                .ToListAsync(ct);
        }

        public async Task<EmployeeDetailsDto> CreateAsync(CreateEmployeeDto dto, CancellationToken ct = default)
        {
            var cleanCnic = NormalizeCnic(dto.CNIC);
            var targetCompanyId = await _db.Departments.IgnoreQueryFilters()
                .Where(d => d.Id == dto.DepartmentId).Select(d => (int?)d.CompanyId).FirstOrDefaultAsync(ct);
            var cnicExists = await _db.Employees.IgnoreQueryFilters()
                .AnyAsync(e => e.CompanyId == targetCompanyId && e.CNIC == cleanCnic, ct);
            if (cnicExists)
                throw new Application.Exceptions.ValidationException(
                    "Duplicate CNIC",
                    new List<string> { "An employee with this CNIC already exists." });

            await ValidateForeignKeysAsync(
                employeeId: null,
                dto.DepartmentId,
                dto.DesignationId,
                dto.GradeId,
                dto.EmployeeStatusId,
                dto.ShiftId,
                dto.SectionId,
                dto.ReportingManagerId,
                ct);

            var code = await _codeGenerator.GenerateAsync(ct);

            var emp = new Employee
            {
                FirstName = dto.FirstName.Trim(),
                LastName = dto.LastName.Trim(),
                FatherName = dto.FatherName.Trim(),
                DateOfBirth = dto.DateOfBirth.Date,
                Gender = dto.Gender,
                CNIC = cleanCnic,
                CNICExpiry = dto.CNICExpiry?.Date,
                BloodGroup = dto.BloodGroup?.Trim(),
                MaritalStatus = dto.MaritalStatus?.Trim(),
                PersonalEmail = dto.PersonalEmail?.Trim(),
                PersonalPhone = dto.PersonalPhone?.Trim(),
                PermanentAddress = dto.PermanentAddress?.Trim(),
                CurrentAddress = dto.CurrentAddress?.Trim(),
                EmergencyContactName = dto.EmergencyContactName?.Trim(),
                EmergencyContactPhone = dto.EmergencyContactPhone?.Trim(),
                EmployeeCode = code,
                JoiningDate = dto.JoiningDate.Date,
                ConfirmationDate = dto.ConfirmationDate?.Date,
                DepartmentId = dto.DepartmentId,
                DesignationId = dto.DesignationId,
                GradeId = dto.GradeId,
                ShiftId = dto.ShiftId,
                SectionId = dto.SectionId,
                EmployeeStatusId = dto.EmployeeStatusId,
                ReportingManagerId = dto.ReportingManagerId,
                BasicSalary = Math.Round(dto.BasicSalary, 2, MidpointRounding.AwayFromZero),
                BankName = dto.BankName?.Trim(),
                BankAccountNumber = dto.BankAccountNumber?.Trim(),
                IBAN = dto.IBAN?.Trim(),
                BankBranchCode = dto.BankBranchCode?.Trim(),
                TaxNumber = dto.TaxNumber?.Trim(),
                IsActive = true,
                CompanyId = targetCompanyId
            };

            await _db.Employees.AddAsync(emp, ct);
            await _db.SalaryIncrements.AddAsync(new SalaryIncrement
            {
                Employee = emp,
                OldBasicSalary = 0m,
                NewBasicSalary = emp.BasicSalary,
                EffectiveDate = emp.JoiningDate,
                Reason = "Initial salary"
            }, ct);

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(emp.Id, ct);
        }

        public async Task<EmployeeDetailsDto> UpdateAsync(int id, UpdateEmployeeDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == id, ct)
                ?? throw new NotFoundException("Employee", id);

            var cleanCnic = NormalizeCnic(dto.CNIC);
            var targetCompanyId = await _db.Departments.IgnoreQueryFilters()
                .Where(d => d.Id == dto.DepartmentId).Select(d => (int?)d.CompanyId).FirstOrDefaultAsync(ct);
            var cnicExists = await _db.Employees.IgnoreQueryFilters()
                .AnyAsync(e => e.Id != id && e.CompanyId == targetCompanyId && e.CNIC == cleanCnic, ct);
            if (cnicExists)
                throw new Application.Exceptions.ValidationException(
                    "Duplicate CNIC",
                    new List<string> { "An employee with this CNIC already exists." });

            await ValidateForeignKeysAsync(
                employeeId: id,
                dto.DepartmentId,
                dto.DesignationId,
                dto.GradeId,
                dto.EmployeeStatusId,
                dto.ShiftId,
                dto.SectionId,
                dto.ReportingManagerId,
                ct);

            emp.FirstName = dto.FirstName.Trim();
            emp.LastName = dto.LastName.Trim();
            emp.FatherName = dto.FatherName.Trim();
            emp.DateOfBirth = dto.DateOfBirth.Date;
            emp.Gender = dto.Gender;
            emp.CNIC = cleanCnic;
            emp.CNICExpiry = dto.CNICExpiry?.Date;
            emp.BloodGroup = dto.BloodGroup?.Trim();
            emp.MaritalStatus = dto.MaritalStatus?.Trim();
            emp.PersonalEmail = dto.PersonalEmail?.Trim();
            emp.PersonalPhone = dto.PersonalPhone?.Trim();
            emp.PermanentAddress = dto.PermanentAddress?.Trim();
            emp.CurrentAddress = dto.CurrentAddress?.Trim();
            emp.EmergencyContactName = dto.EmergencyContactName?.Trim();
            emp.EmergencyContactPhone = dto.EmergencyContactPhone?.Trim();
            emp.JoiningDate = dto.JoiningDate.Date;
            emp.ConfirmationDate = dto.ConfirmationDate?.Date;
            emp.ResignationDate = dto.ResignationDate?.Date;
            emp.TerminationDate = dto.TerminationDate?.Date;
            emp.IsActive = dto.IsActive;
            emp.DepartmentId = dto.DepartmentId;
            if (targetCompanyId.HasValue) emp.CompanyId = targetCompanyId;
            emp.DesignationId = dto.DesignationId;
            emp.GradeId = dto.GradeId;
            emp.ShiftId = dto.ShiftId;
            emp.SectionId = dto.SectionId;
            emp.EmployeeStatusId = dto.EmployeeStatusId;
            emp.ReportingManagerId = dto.ReportingManagerId;
            emp.BankName = dto.BankName?.Trim();
            emp.BankAccountNumber = dto.BankAccountNumber?.Trim();
            emp.IBAN = dto.IBAN?.Trim();
            emp.BankBranchCode = dto.BankBranchCode?.Trim();
            emp.TaxNumber = dto.TaxNumber?.Trim();

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(emp.Id, ct);
        }

        public async Task SoftDeleteAsync(int id, CancellationToken ct = default)
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == id, ct)
                ?? throw new NotFoundException("Employee", id);

            var hasSubordinates = await _db.Employees.AnyAsync(e => e.ReportingManagerId == id, ct);
            if (hasSubordinates)
                throw new ConflictException("Cannot delete an employee who still has direct reports. Reassign subordinates first.");

            emp.IsActive = false;
            _db.Employees.Remove(emp);
            await _db.SaveChangesAsync(ct);
        }

        public async Task UploadPhotoAsync(int id, IFormFile file, CancellationToken ct = default)
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == id, ct)
                ?? throw new NotFoundException("Employee", id);

            if (file == null || file.Length == 0)
                throw new DomainException("Photo file is empty.");
            if (file.Length > 2 * 1024 * 1024)
                throw new DomainException("Photo must be 2 MB or smaller.");

            var ext = Path.GetExtension(file.FileName);
            if (!_photoExts.Contains(ext))
                throw new DomainException("Only .jpg, .jpeg, .png and .webp photos are allowed.");

            var oldPath = emp.PhotoPath;
            await using var stream = file.OpenReadStream();
            emp.PhotoPath = await _storage.SaveAsync(stream, file.FileName, $"employees/{id}/photo", ct);
            await _db.SaveChangesAsync(ct);

            if (!string.IsNullOrEmpty(oldPath))
                await _storage.DeleteAsync(oldPath, ct);
        }

        public async Task<(Stream Stream, string ContentType)> GetPhotoAsync(int id, CancellationToken ct = default)
        {
            var photoPath = await _db.Employees.AsNoTracking()
                .Where(e => e.Id == id)
                .Select(e => e.PhotoPath)
                .FirstOrDefaultAsync(ct);

            if (string.IsNullOrWhiteSpace(photoPath))
                throw new NotFoundException("Employee photo not found.");

            var ext = Path.GetExtension(photoPath).ToLowerInvariant();
            var contentType = ext switch
            {
                ".png" => "image/png",
                ".webp" => "image/webp",
                _ => "image/jpeg"
            };

            var stream = await _storage.OpenReadAsync(photoPath, ct);
            return (stream, contentType);
        }

        public async Task<int> CreateLoginAsync(int id, CreateEmployeeLoginDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.Id == id, ct)
                ?? throw new NotFoundException("Employee", id);

            if (emp.UserId.HasValue || await _db.Users.AnyAsync(u => u.EmployeeId == id, ct))
                throw new ConflictException("This employee already has a linked login account.");

            var email = dto.Email.Trim();
            if (await _db.Users.IgnoreQueryFilters().AnyAsync(u => u.Email == email, ct))
                throw new ConflictException($"A user with email '{email}' already exists.");

            var user = new User
            {
                FullName = $"{emp.FirstName} {emp.LastName}".Trim(),
                Email = email,
                PasswordHash = _hasher.Hash(dto.Password),
                EmployeeId = emp.Id,
                IsActive = true
            };

            await _db.Users.AddAsync(user, ct);
            var empRole = await _db.Roles.FirstOrDefaultAsync(r => r.Name == "Employee" && r.IsActive, ct);
            if (empRole != null)
            {
                await _db.UserRoles.AddAsync(new UserRole { User = user, RoleId = empRole.Id }, ct);
            }

            await _db.SaveChangesAsync(ct);
            emp.UserId = user.Id;
            await _db.SaveChangesAsync(ct);
            return user.Id;
        }

        private static string NormalizeCnic(string raw) => raw.Replace("-", "").Trim();

        private async Task ValidateForeignKeysAsync(
            int? employeeId,
            int departmentId,
            int designationId,
            int gradeId,
            int employeeStatusId,
            int? shiftId,
            int? sectionId,
            int? reportingManagerId,
            CancellationToken ct)
        {
            if (!await _db.Departments.AnyAsync(d => d.Id == departmentId, ct))
                throw new NotFoundException("Department", departmentId);
            if (!await _db.Designations.AnyAsync(d => d.Id == designationId, ct))
                throw new NotFoundException("Designation", designationId);
            if (!await _db.Grades.AnyAsync(g => g.Id == gradeId, ct))
                throw new NotFoundException("Grade", gradeId);
            if (!await _db.EmployeeStatuses.AnyAsync(s => s.Id == employeeStatusId, ct))
                throw new NotFoundException("EmployeeStatus", employeeStatusId);

            if (shiftId.HasValue && !await _db.Shifts.AnyAsync(s => s.Id == shiftId.Value, ct))
                throw new NotFoundException("Shift", shiftId.Value);

            if (sectionId.HasValue)
            {
                var sec = await _db.Sections.AsNoTracking()
                    .Where(s => s.Id == sectionId.Value)
                    .Select(s => new { s.Id, s.DepartmentId })
                    .FirstOrDefaultAsync(ct)
                    ?? throw new NotFoundException("Section", sectionId.Value);

                if (sec.DepartmentId != departmentId)
                    throw new DomainException("Selected section does not belong to the selected department.");
            }

            if (reportingManagerId.HasValue)
            {
                if (employeeId.HasValue && reportingManagerId.Value == employeeId.Value)
                    throw new DomainException("An employee cannot be their own reporting manager.");

                if (!await _db.Employees.AnyAsync(e => e.Id == reportingManagerId.Value, ct))
                    throw new NotFoundException("Reporting Manager", reportingManagerId.Value);

                if (employeeId.HasValue)
                {
                    var ancestors = await _db.Database.SqlQuery<int>($@"
                        WITH Ancestors AS (
                            SELECT ReportingManagerId AS MgrId
                            FROM Employees
                            WHERE Id = {reportingManagerId.Value} AND IsDeleted = 0
                            UNION ALL
                            SELECT e.ReportingManagerId
                            FROM Employees e
                            INNER JOIN Ancestors a ON e.Id = a.MgrId
                            WHERE e.IsDeleted = 0 AND a.MgrId IS NOT NULL
                        )
                        SELECT MgrId AS Value
                        FROM Ancestors
                        WHERE MgrId = {employeeId.Value}
                        OPTION (MAXRECURSION 20)").ToListAsync(ct);

                    if (ancestors.Count > 0)
                        throw new DomainException("Assigning this reporting manager would create a hierarchy cycle.");
                }
            }
        }
    }
}
