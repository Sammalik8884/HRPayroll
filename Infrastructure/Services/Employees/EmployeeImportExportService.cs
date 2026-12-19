using System.Drawing;
using System.Globalization;
using Application.DTOs.Employees;
using Application.DTOs.System;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Enums;
using FluentValidation;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using OfficeOpenXml;
using OfficeOpenXml.Style;

namespace Infrastructure.Services.Employees
{
    public class EmployeeImportExportService : IEmployeeImportExportService
    {
        private const int MaxExportRows = 10_000;
        private const int MaxImportRows = 1_000;
        private const long MaxFileBytes = 5 * 1024 * 1024;

        private static readonly string[] DateFormats =
        {
            "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy", "dd-MM-yyyy", "M/d/yyyy", "d/M/yyyy"
        };

        private static readonly string[] TemplateHeaders =
        {
            "FirstName*", "LastName*", "FatherName*", "DateOfBirth*", "Gender*", "CNIC*",
            "PersonalEmail", "PersonalPhone", "JoiningDate*", "Department*", "Designation*",
            "Grade*", "EmployeeStatus*", "Shift", "Section", "BasicSalary*",
            "BankName", "BankAccountNumber", "IBAN", "BankBranchCode", "TaxNumber",
            "CurrentAddress", "PermanentAddress"
        };

        private readonly HRPayrollDbContext _db;
        private readonly IEmployeeService _employeeService;
        private readonly IValidator<CreateEmployeeDto> _createValidator;

        public EmployeeImportExportService(
            HRPayrollDbContext db,
            IEmployeeService employeeService,
            IValidator<CreateEmployeeDto> createValidator)
        {
            _db = db;
            _employeeService = employeeService;
            _createValidator = createValidator;
        }

        public async Task<byte[]> ExportExcelAsync(EmployeeQuery query, CancellationToken ct = default)
        {
            var q = _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Include(e => e.Designation)
                .Include(e => e.Grade)
                .Include(e => e.Shift)
                .Include(e => e.Section)
                .Include(e => e.EmployeeStatus)
                .Include(e => e.ReportingManager)
                .AsQueryable();

            if (query.DepartmentId.HasValue) q = q.Where(e => e.DepartmentId == query.DepartmentId.Value);
            if (query.DesignationId.HasValue) q = q.Where(e => e.DesignationId == query.DesignationId.Value);
            if (query.GradeId.HasValue) q = q.Where(e => e.GradeId == query.GradeId.Value);
            if (query.EmployeeStatusId.HasValue) q = q.Where(e => e.EmployeeStatusId == query.EmployeeStatusId.Value);
            if (query.ShiftId.HasValue) q = q.Where(e => e.ShiftId == query.ShiftId.Value);
            if (query.IsActive.HasValue) q = q.Where(e => e.IsActive == query.IsActive.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                var cnicNorm = s.Replace("-", string.Empty);
                q = q.Where(e =>
                    e.EmployeeCode.ToLower().Contains(s)
                    || (e.FirstName + " " + e.LastName).ToLower().Contains(s)
                    || e.CNIC.Contains(cnicNorm));
            }

            var items = await q.OrderBy(e => e.EmployeeCode).Take(MaxExportRows + 1).ToListAsync(ct);
            if (items.Count > MaxExportRows)
                throw new Application.Exceptions.ValidationException("Too many rows to export; narrow your filters.");

            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add("Employees");

            string[] headers =
            {
                "Code", "FirstName", "LastName", "FatherName", "DateOfBirth", "Gender", "CNIC",
                "Email", "Phone", "JoiningDate", "Department", "Designation", "Grade",
                "EmployeeStatus", "Shift", "Section", "ReportingManager", "BasicSalary",
                "BankName", "BankAccountNumber", "IBAN", "BankBranchCode", "TaxNumber",
                "CurrentAddress", "PermanentAddress", "Active"
            };

            for (int c = 0; c < headers.Length; c++)
            {
                var cell = ws.Cells[1, c + 1];
                cell.Value = headers[c];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.PatternType = ExcelFillStyle.Solid;
                cell.Style.Fill.BackgroundColor.SetColor(Color.FromArgb(245, 224, 163));
            }
            ws.View.FreezePanes(2, 1);

            for (int i = 0; i < items.Count; i++)
            {
                var e = items[i];
                int r = i + 2;
                ws.Cells[r, 1].Value = e.EmployeeCode;
                ws.Cells[r, 2].Value = e.FirstName;
                ws.Cells[r, 3].Value = e.LastName;
                ws.Cells[r, 4].Value = e.FatherName;
                ws.Cells[r, 5].Value = e.DateOfBirth;
                ws.Cells[r, 5].Style.Numberformat.Format = "yyyy-mm-dd";
                ws.Cells[r, 6].Value = e.Gender.ToString();
                ws.Cells[r, 7].Value = e.CNIC;
                ws.Cells[r, 8].Value = e.PersonalEmail;
                ws.Cells[r, 9].Value = e.PersonalPhone;
                ws.Cells[r, 10].Value = e.JoiningDate;
                ws.Cells[r, 10].Style.Numberformat.Format = "yyyy-mm-dd";
                ws.Cells[r, 11].Value = e.Department.Name;
                ws.Cells[r, 12].Value = e.Designation.Name;
                ws.Cells[r, 13].Value = e.Grade.Name;
                ws.Cells[r, 14].Value = e.EmployeeStatus.Name;
                ws.Cells[r, 15].Value = e.Shift?.Name ?? string.Empty;
                ws.Cells[r, 16].Value = e.Section?.Name ?? string.Empty;
                ws.Cells[r, 17].Value = e.ReportingManager != null ? $"{e.ReportingManager.FirstName} {e.ReportingManager.LastName}" : string.Empty;
                ws.Cells[r, 18].Value = e.BasicSalary;
                ws.Cells[r, 18].Style.Numberformat.Format = "#,##0.00";
                ws.Cells[r, 19].Value = e.BankName;
                ws.Cells[r, 20].Value = e.BankAccountNumber;
                ws.Cells[r, 21].Value = e.IBAN;
                ws.Cells[r, 22].Value = e.BankBranchCode;
                ws.Cells[r, 23].Value = e.TaxNumber;
                ws.Cells[r, 24].Value = e.CurrentAddress;
                ws.Cells[r, 25].Value = e.PermanentAddress;
                ws.Cells[r, 26].Value = e.IsActive ? "Yes" : "No";
            }

            if (ws.Dimension is not null)
                ws.Cells[ws.Dimension.Address].AutoFitColumns(10, 40);

            return package.GetAsByteArray();
        }

        public async Task<byte[]> DownloadTemplateAsync(CancellationToken ct = default)
        {
            var depts = await _db.Departments.AsNoTracking().Select(d => d.Name).OrderBy(n => n).ToListAsync(ct);
            var desigs = await _db.Designations.AsNoTracking().Where(d => d.IsActive).Select(d => d.Name).OrderBy(n => n).ToListAsync(ct);
            var grades = await _db.Grades.AsNoTracking().Where(g => g.IsActive).Select(g => g.Name).OrderBy(n => n).ToListAsync(ct);
            var statuses = await _db.EmployeeStatuses.AsNoTracking().Where(s => s.IsActive).Select(s => s.Name).OrderBy(n => n).ToListAsync(ct);
            var shifts = await _db.Shifts.AsNoTracking().Where(s => s.IsActive).Select(s => s.Name).OrderBy(n => n).ToListAsync(ct);
            var sections = await _db.Sections.AsNoTracking().Where(s => s.IsActive).Select(s => s.Name).OrderBy(n => n).ToListAsync(ct);

            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add("Employees");
            for (int c = 0; c < TemplateHeaders.Length; c++)
            {
                var cell = ws.Cells[1, c + 1];
                cell.Value = TemplateHeaders[c];
                cell.Style.Font.Bold = true;
                cell.Style.Fill.PatternType = ExcelFillStyle.Solid;
                cell.Style.Fill.BackgroundColor.SetColor(Color.FromArgb(245, 224, 163));
            }
            ws.View.FreezePanes(2, 1);

            // Sample row matching first available lookups
            ws.Cells[2, 1].Value = "Ayesha";
            ws.Cells[2, 2].Value = "Tariq";
            ws.Cells[2, 3].Value = "Tariq Mahmood";
            ws.Cells[2, 4].Value = "1996-05-14";
            ws.Cells[2, 5].Value = "Female";
            ws.Cells[2, 6].Value = "35202-9876543-2";
            ws.Cells[2, 7].Value = "ayesha.tariq@example.com";
            ws.Cells[2, 8].Value = "03001234567";
            ws.Cells[2, 9].Value = DateTime.UtcNow.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            ws.Cells[2, 10].Value = depts.FirstOrDefault() ?? "Engineering";
            ws.Cells[2, 11].Value = desigs.FirstOrDefault() ?? "Software Engineer";
            ws.Cells[2, 12].Value = grades.FirstOrDefault() ?? "G1";
            ws.Cells[2, 13].Value = statuses.FirstOrDefault() ?? "Permanent";
            ws.Cells[2, 14].Value = shifts.FirstOrDefault() ?? "";
            ws.Cells[2, 15].Value = sections.FirstOrDefault() ?? "";
            ws.Cells[2, 16].Value = 75000;

            ws.Cells[ws.Dimension.Address].AutoFitColumns(12, 36);

            var lookups = package.Workbook.Worksheets.Add("Lookups");
            string[] lHeaders = { "Departments", "Designations", "Grades", "EmployeeStatuses", "Shifts", "Sections" };
            var lists = new[] { depts, desigs, grades, statuses, shifts, sections };

            for (int c = 0; c < lHeaders.Length; c++)
            {
                lookups.Cells[1, c + 1].Value = lHeaders[c];
                lookups.Cells[1, c + 1].Style.Font.Bold = true;
                for (int r = 0; r < lists[c].Count; r++)
                    lookups.Cells[r + 2, c + 1].Value = lists[c][r];
            }
            if (lookups.Dimension is not null)
                lookups.Cells[lookups.Dimension.Address].AutoFitColumns(12, 36);

            return package.GetAsByteArray();
        }

        public async Task<EmployeeImportResultDto> ImportExcelAsync(IFormFile file, bool dryRun, CancellationToken ct = default)
        {
            if (file is null || file.Length == 0)
                throw new Application.Exceptions.ValidationException("Please upload a non-empty .xlsx file.");
            if (!file.FileName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase))
                throw new Application.Exceptions.ValidationException("Only .xlsx files are supported.");
            if (file.Length > MaxFileBytes)
                throw new Application.Exceptions.ValidationException("Import file size cannot exceed 5 MB.");

            await using var stream = file.OpenReadStream();
            using var package = new ExcelPackage(stream);
            var ws = package.Workbook.Worksheets.FirstOrDefault()
                ?? throw new Application.Exceptions.ValidationException("Workbook does not contain any sheets.");

            if (ws.Dimension is null || ws.Dimension.Rows < 2)
                throw new Application.Exceptions.ValidationException("Sheet has no data rows.");

            int dataRows = ws.Dimension.End.Row - 1;
            if (dataRows > MaxImportRows)
                throw new Application.Exceptions.ValidationException($"Maximum {MaxImportRows} rows supported per import (found {dataRows}).");

            var colIndex = BuildHeaderMap(ws);

            var depts = await _db.Departments.AsNoTracking().ToDictionaryAsync(d => d.Name.Trim(), d => d.Id, StringComparer.OrdinalIgnoreCase, ct);
            var desigs = await _db.Designations.AsNoTracking().ToDictionaryAsync(d => d.Name.Trim(), d => d.Id, StringComparer.OrdinalIgnoreCase, ct);
            var grades = await _db.Grades.AsNoTracking().ToDictionaryAsync(g => g.Name.Trim(), g => g.Id, StringComparer.OrdinalIgnoreCase, ct);
            var statuses = await _db.EmployeeStatuses.AsNoTracking().ToDictionaryAsync(s => s.Name.Trim(), s => s.Id, StringComparer.OrdinalIgnoreCase, ct);
            var shifts = await _db.Shifts.AsNoTracking().ToDictionaryAsync(s => s.Name.Trim(), s => s.Id, StringComparer.OrdinalIgnoreCase, ct);
            var sections = await _db.Sections.AsNoTracking().ToDictionaryAsync(s => s.Name.Trim(), s => s.Id, StringComparer.OrdinalIgnoreCase, ct);

            var existingCnics = (await _db.Employees.IgnoreQueryFilters().AsNoTracking().Select(e => e.CNIC).ToListAsync(ct))
                .Select(c => c.Replace("-", string.Empty).Trim())
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var seenCnicsInFile = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var errors = new List<ImportRowErrorDto>();
            var validDtos = new List<CreateEmployeeDto>();
            int totalNonEmptyRows = 0;

            for (int r = 2; r <= ws.Dimension.End.Row; r++)
            {
                bool allEmpty = true;
                for (int c = 1; c <= ws.Dimension.End.Column; c++)
                {
                    if (ws.Cells[r, c].Value is not null && !string.IsNullOrWhiteSpace(ws.Cells[r, c].Text))
                    {
                        allEmpty = false;
                        break;
                    }
                }
                if (allEmpty) continue;

                totalNonEmptyRows++;
                int initialErrCount = errors.Count;

                string ReadText(string key) =>
                    colIndex.TryGetValue(key, out int col) ? (ws.Cells[r, col].Text?.Trim() ?? string.Empty) : string.Empty;

                object? ReadRaw(string key) =>
                    colIndex.TryGetValue(key, out int col) ? ws.Cells[r, col].Value : null;

                var firstName = ReadText("firstname");
                var lastName = ReadText("lastname");
                var fatherName = ReadText("fathername");
                var cnicRaw = ReadText("cnic");
                var cleanCnic = cnicRaw.Replace("-", string.Empty).Trim();

                if (!TryParseDate(ReadRaw("dateofbirth"), ReadText("dateofbirth"), out var dob))
                    errors.Add(new(r, "DateOfBirth", "Invalid DateOfBirth."));

                if (!Enum.TryParse<GenderEnum>(ReadText("gender"), true, out var gender))
                    errors.Add(new(r, "Gender", "Gender must be Male, Female, or Other."));

                if (!TryParseDate(ReadRaw("joiningdate"), ReadText("joiningdate"), out var joinDate))
                    errors.Add(new(r, "JoiningDate", "Invalid JoiningDate."));

                var deptName = ReadText("department");
                if (!depts.TryGetValue(deptName, out var deptId))
                    errors.Add(new(r, "Department", $"Department '{deptName}' not found."));

                var desigName = ReadText("designation");
                if (!desigs.TryGetValue(desigName, out var desigId))
                    errors.Add(new(r, "Designation", $"Designation '{desigName}' not found."));

                var gradeName = ReadText("grade");
                if (!grades.TryGetValue(gradeName, out var gradeId))
                    errors.Add(new(r, "Grade", $"Grade '{gradeName}' not found."));

                var statusName = ReadText("employeestatus");
                if (!statuses.TryGetValue(statusName, out var statusId))
                    errors.Add(new(r, "EmployeeStatus", $"EmployeeStatus '{statusName}' not found."));

                int? shiftId = null;
                var shiftName = ReadText("shift");
                if (!string.IsNullOrWhiteSpace(shiftName))
                {
                    if (shifts.TryGetValue(shiftName, out var sid)) shiftId = sid;
                    else errors.Add(new(r, "Shift", $"Shift '{shiftName}' not found."));
                }

                int? sectionId = null;
                var sectionName = ReadText("section");
                if (!string.IsNullOrWhiteSpace(sectionName))
                {
                    if (sections.TryGetValue(sectionName, out var secId)) sectionId = secId;
                    else errors.Add(new(r, "Section", $"Section '{sectionName}' not found."));
                }

                if (!decimal.TryParse(ReadText("basicsalary"), NumberStyles.Any, CultureInfo.InvariantCulture, out var basic) || basic <= 0m)
                    errors.Add(new(r, "BasicSalary", "BasicSalary must be a positive number."));

                if (!string.IsNullOrEmpty(cleanCnic))
                {
                    if (!seenCnicsInFile.Add(cleanCnic))
                        errors.Add(new(r, "CNIC", $"Duplicate CNIC '{cnicRaw}' inside uploaded file."));
                    else if (existingCnics.Contains(cleanCnic))
                        errors.Add(new(r, "CNIC", $"Employee with CNIC '{cnicRaw}' already exists in database."));
                }

                var dto = new CreateEmployeeDto
                {
                    FirstName = firstName,
                    LastName = lastName,
                    FatherName = fatherName,
                    DateOfBirth = dob,
                    Gender = gender,
                    CNIC = cnicRaw,
                    PersonalEmail = NullIfEmpty(ReadText("personalemail")),
                    PersonalPhone = NullIfEmpty(ReadText("personalphone")),
                    JoiningDate = joinDate,
                    DepartmentId = deptId,
                    DesignationId = desigId,
                    GradeId = gradeId,
                    EmployeeStatusId = statusId,
                    ShiftId = shiftId,
                    SectionId = sectionId,
                    BasicSalary = basic,
                    BankName = NullIfEmpty(ReadText("bankname")),
                    BankAccountNumber = NullIfEmpty(ReadText("bankaccountnumber")),
                    IBAN = NullIfEmpty(ReadText("iban")),
                    BankBranchCode = NullIfEmpty(ReadText("bankbranchcode")),
                    TaxNumber = NullIfEmpty(ReadText("taxnumber")),
                    CurrentAddress = NullIfEmpty(ReadText("currentaddress")),
                    PermanentAddress = NullIfEmpty(ReadText("permanentaddress"))
                };

                var valRes = await _createValidator.ValidateAsync(dto, ct);
                if (!valRes.IsValid)
                {
                    foreach (var err in valRes.Errors)
                    {
                        if (!errors.Any(x => x.RowNumber == r && x.Field == err.PropertyName && x.Message == err.ErrorMessage))
                            errors.Add(new(r, err.PropertyName, err.ErrorMessage));
                    }
                }

                if (errors.Count == initialErrCount)
                    validDtos.Add(dto);
            }

            if (dryRun || errors.Count > 0 || validDtos.Count == 0)
            {
                return new EmployeeImportResultDto
                {
                    TotalRows = totalNonEmptyRows,
                    ValidRows = validDtos.Count,
                    CreatedCount = 0,
                    Errors = errors
                };
            }

            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                int created = 0;
                foreach (var dto in validDtos)
                {
                    await _employeeService.CreateAsync(dto, ct);
                    created++;
                }

                await tx.CommitAsync(ct);
                return new EmployeeImportResultDto
                {
                    TotalRows = totalNonEmptyRows,
                    ValidRows = validDtos.Count,
                    CreatedCount = created,
                    Errors = errors
                };
            }
            catch
            {
                await tx.RollbackAsync(ct);
                throw;
            }
        }

        private static Dictionary<string, int> BuildHeaderMap(ExcelWorksheet ws)
        {
            var map = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            for (int c = 1; c <= ws.Dimension.End.Column; c++)
            {
                var raw = ws.Cells[1, c].Text ?? string.Empty;
                var norm = new string(raw.Where(char.IsLetterOrDigit).ToArray()).ToLowerInvariant();
                if (!string.IsNullOrEmpty(norm) && !map.ContainsKey(norm))
                    map[norm] = c;
            }
            return map;
        }

        private static bool TryParseDate(object? rawVal, string text, out DateTime dt)
        {
            if (rawVal is DateTime d) { dt = d.Date; return true; }
            if (rawVal is double oa && oa > 1) { dt = DateTime.FromOADate(oa).Date; return true; }
            if (DateTime.TryParseExact(text, DateFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out dt))
            { dt = dt.Date; return true; }
            if (DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.None, out dt))
            { dt = dt.Date; return true; }
            dt = default;
            return false;
        }

        private static string? NullIfEmpty(string s) => string.IsNullOrWhiteSpace(s) ? null : s;
    }
}
