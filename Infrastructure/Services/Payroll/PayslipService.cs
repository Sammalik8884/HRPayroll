using System.IO.Compression;
using System.Text.Json;
using Application.DTOs.Payroll;
using Application.Exceptions;
using Application.Interfaces;
using Application.Payroll;
using Application.Security;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Payroll
{
    internal static class PayslipAssembler
    {
        public static PayslipDto FromDetail(
            PayrollDetail detail,
            PayrollRun run,
            Employee emp,
            string companyName,
            string? companyAddress)
        {
            PayrollBreakdown breakdown = new();
            if (!string.IsNullOrWhiteSpace(detail.BreakdownJson))
            {
                breakdown = JsonSerializer.Deserialize<PayrollBreakdown>(
                    detail.BreakdownJson,
                    PayrollRunService.JsonOpts) ?? new PayrollBreakdown();
            }

            var earnings = new List<PayslipLineDto>
            {
                new("Basic Salary", detail.BasicSalary)
            };
            foreach (var a in breakdown.Allowances)
            {
                if (a.FinalAmount != 0m)
                    earnings.Add(new PayslipLineDto(a.Name, a.FinalAmount, a.IsOverridden ? "Overridden" : null));
            }
            if (breakdown.LeaveEncashmentAmount > 0m)
                earnings.Add(new PayslipLineDto("Leave Encashment", breakdown.LeaveEncashmentAmount));
            if (detail.OvertimeAmount > 0m)
                earnings.Add(new PayslipLineDto("Overtime", detail.OvertimeAmount, $"{detail.OvertimeHours:0.##} hrs"));

            var lessGross = new List<PayslipLineDto>();
            if (detail.AbsentDeduction > 0m)
                lessGross.Add(new PayslipLineDto("Absent / Unpaid Leave Deduction", detail.AbsentDeduction, $"{breakdown.EffectiveAbsentDays:0.##} day(s)"));
            if (detail.LateDeduction > 0m)
                lessGross.Add(new PayslipLineDto("Late Deduction", detail.LateDeduction, $"{breakdown.LateDeductionDays} day(s)"));

            var deductions = new List<PayslipLineDto>();
            foreach (var d in breakdown.Deductions)
            {
                if (d.FinalAmount != 0m)
                    deductions.Add(new PayslipLineDto(d.Name, d.FinalAmount, d.IsOverridden ? "Overridden" : null));
            }
            foreach (var f in breakdown.Funds)
            {
                if (f.EmployeeAmount != 0m)
                    deductions.Add(new PayslipLineDto($"{f.Name} (Employee)", f.EmployeeAmount, $"{f.EmployeePercent:0.##}%"));
            }
            if (detail.EOBI > 0m) deductions.Add(new PayslipLineDto("EOBI (Employee)", detail.EOBI));
            if (detail.SESSI > 0m) deductions.Add(new PayslipLineDto("SESSI", detail.SESSI));
            if (detail.LoanDeduction > 0m) deductions.Add(new PayslipLineDto("Loan Installment", detail.LoanDeduction));
            if (detail.AdvanceDeduction > 0m) deductions.Add(new PayslipLineDto("Advance Recovery", detail.AdvanceDeduction));

            var employer = new List<PayslipLineDto>();
            foreach (var f in breakdown.Funds)
            {
                if (f.EmployerAmount > 0m)
                    employer.Add(new PayslipLineDto($"{f.Name} (Employer)", f.EmployerAmount, $"{f.EmployerPercent:0.##}%"));
            }
            if (breakdown.EobiEmployer > 0m)
                employer.Add(new PayslipLineDto("EOBI (Employer)", breakdown.EobiEmployer));

            decimal totalDeductions = detail.TotalDeductions
                + detail.TotalFundsEmployee
                + detail.EOBI
                + detail.SESSI
                + detail.LoanDeduction
                + detail.AdvanceDeduction;

            return new PayslipDto
            {
                DetailId = detail.Id,
                PayrollRunId = run.Id,
                Year = run.Year,
                Month = run.Month,
                RunStatus = run.Status,
                CompanyName = companyName,
                CompanyAddress = companyAddress,
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                DepartmentName = emp.Department?.Name ?? string.Empty,
                DesignationName = emp.Designation?.Name ?? string.Empty,
                GradeName = emp.Grade?.Name ?? string.Empty,
                BankName = emp.BankName,
                BankAccountNumber = emp.BankAccountNumber,
                IBAN = emp.IBAN,
                PresentDays = detail.PresentDays,
                AbsentDays = detail.AbsentDays,
                EffectiveAbsentDays = breakdown.EffectiveAbsentDays,
                HalfDays = breakdown.HalfDays,
                LateDays = detail.LateDays,
                LateDeductionDays = breakdown.LateDeductionDays,
                UnpaidLeaveDays = breakdown.UnpaidLeaveDays,
                OvertimeHours = detail.OvertimeHours,
                PayableOtHours = breakdown.PayableOtHours,
                BasicSalary = detail.BasicSalary,
                EarningsLines = earnings,
                LessFromGrossLines = lessGross,
                DeductionLines = deductions,
                EmployerContributions = employer,
                GrossSalary = detail.GrossSalary,
                TotalDeductionsAndContributions = PayrollContext.RoundMoney(totalDeductions),
                NetSalary = detail.NetSalary,
                NetClampedToZero = breakdown.NetClampedToZero,
                Steps = breakdown.Steps
            };
        }

        public static PayslipDto FromContext(
            Employee emp,
            int year,
            int month,
            PayrollContext ctx,
            string companyName,
            string? companyAddress)
        {
            var fakeRun = new PayrollRun { Id = 0, Year = year, Month = month, Status = PayrollRunStatus.Provisional };
            var fakeDetail = new PayrollDetail
            {
                Id = 0,
                EmployeeId = emp.Id,
                BasicSalary = ctx.BasicSalary,
                TotalAllowances = ctx.TotalAllowances,
                TotalDeductions = ctx.TotalDeductions,
                TotalFundsEmployee = ctx.FundEmployee,
                TotalFundsEmployer = ctx.FundEmployer,
                OvertimeAmount = ctx.OvertimeAmount,
                AbsentDeduction = ctx.AbsentDeduction,
                LateDeduction = ctx.LateDeduction,
                LoanDeduction = ctx.LoanDeduction,
                AdvanceDeduction = ctx.AdvanceDeduction,
                EOBI = ctx.EobiEmployee,
                SESSI = ctx.Sessi,
                GrossSalary = ctx.Gross,
                NetSalary = ctx.Net,
                PresentDays = ctx.PresentDays,
                AbsentDays = ctx.Attendance.AbsentCount,
                LateDays = ctx.Attendance.LateCount,
                OvertimeHours = ctx.PayableOtHours,
                BreakdownJson = JsonSerializer.Serialize(PayrollBreakdown.FromContext(ctx), PayrollRunService.JsonOpts)
            };

            return FromDetail(fakeDetail, fakeRun, emp, companyName, companyAddress);
        }
    }

    public class PayslipService : IPayslipService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ICurrentUserService _currentUser;
        private readonly IPermissionService _permissions;
        private readonly IPdfService _pdf;

        public PayslipService(
            HRPayrollDbContext db,
            ICurrentUserService currentUser,
            IPermissionService permissions,
            IPdfService pdf)
        {
            _db = db;
            _currentUser = currentUser;
            _permissions = permissions;
            _pdf = pdf;
        }

        public async Task<PayslipDto> GetPayslipAsync(int detailId, CancellationToken ct = default)
        {
            var callerUserId = RequireUserId();
            var detail = await _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.PayrollRun)
                .Include(d => d.Employee).ThenInclude(e => e.Department)
                .Include(d => d.Employee).ThenInclude(e => e.Designation)
                .Include(d => d.Employee).ThenInclude(e => e.Grade)
                .FirstOrDefaultAsync(d => d.Id == detailId && !d.PayrollRun.IsDeleted, ct)
                ?? throw new NotFoundException(nameof(PayrollDetail), detailId);

            bool hasPayrollView = await _permissions.HasPermissionAsync(callerUserId, Permissions.PayrollView, ct);
            if (!hasPayrollView)
            {
                bool hasPayslipsView = await _permissions.HasPermissionAsync(callerUserId, Permissions.PayslipsView, ct);
                bool isOwner = detail.Employee.UserId == callerUserId;
                bool isFinal = detail.PayrollRun.Status == PayrollRunStatus.Final;

                if (!(hasPayslipsView && isOwner && isFinal))
                    throw new UnauthorizedException("You are not authorized to view this payslip.");
            }

            var company = await _db.Companies.AsNoTracking().OrderBy(c => c.Id).FirstOrDefaultAsync(ct);
            return PayslipAssembler.FromDetail(
                detail,
                detail.PayrollRun,
                detail.Employee,
                company?.Name ?? "Enterprise HRM",
                company?.Address);
        }

        public async Task<List<MyPayslipItemDto>> GetMyPayslipsAsync(int? year, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var empId = await _db.Employees
                .AsNoTracking()
                .Where(e => e.UserId == userId)
                .Select(e => (int?)e.Id)
                .FirstOrDefaultAsync(ct);

            if (!empId.HasValue)
                return new List<MyPayslipItemDto>();

            var q = _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.PayrollRun)
                .Where(d => d.EmployeeId == empId.Value
                    && !d.PayrollRun.IsDeleted
                    && d.PayrollRun.Status == PayrollRunStatus.Final);

            if (year.HasValue)
                q = q.Where(d => d.PayrollRun.Year == year.Value);

            return await q
                .OrderByDescending(d => d.PayrollRun.Year)
                .ThenByDescending(d => d.PayrollRun.Month)
                .Select(d => new MyPayslipItemDto
                {
                    DetailId = d.Id,
                    PayrollRunId = d.PayrollRunId,
                    Year = d.PayrollRun.Year,
                    Month = d.PayrollRun.Month,
                    BasicSalary = d.BasicSalary,
                    GrossSalary = d.GrossSalary,
                    NetSalary = d.NetSalary,
                    PresentDays = d.PresentDays,
                    AbsentDays = d.AbsentDays,
                    FinalizedAt = d.PayrollRun.FinalizedAt
                }).ToListAsync(ct);
        }

        public async Task<(byte[] Bytes, string FileName)> DownloadPdfAsync(int detailId, CancellationToken ct = default)
        {
            var dto = await GetPayslipAsync(detailId, ct);
            var pdfBytes = _pdf.GeneratePayslipPdf(dto);
            var safeCode = SanitizeFilePart(dto.EmployeeCode);
            return (pdfBytes, $"payslip-{safeCode}-{dto.Year}-{dto.Month:00}.pdf");
        }

        public async Task<(byte[] Bytes, string FileName)> DownloadRunZipAsync(int runId, CancellationToken ct = default)
        {
            var run = await _db.PayrollRuns.AsNoTracking().FirstOrDefaultAsync(r => r.Id == runId, ct)
                ?? throw new NotFoundException(nameof(PayrollRun), runId);

            var details = await _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.Employee).ThenInclude(e => e.Department)
                .Include(d => d.Employee).ThenInclude(e => e.Designation)
                .Include(d => d.Employee).ThenInclude(e => e.Grade)
                .Where(d => d.PayrollRunId == runId)
                .OrderBy(d => d.Employee.EmployeeCode)
                .ToListAsync(ct);

            var company = await _db.Companies.AsNoTracking().OrderBy(c => c.Id).FirstOrDefaultAsync(ct);
            var companyName = company?.Name ?? "Enterprise HRM";
            var companyAddr = company?.Address;

            using var ms = new MemoryStream();
            using (var zip = new ZipArchive(ms, ZipArchiveMode.Create, leaveOpen: true))
            {
                foreach (var detail in details)
                {
                    ct.ThrowIfCancellationRequested();
                    var dto = PayslipAssembler.FromDetail(detail, run, detail.Employee, companyName, companyAddr);
                    var pdf = _pdf.GeneratePayslipPdf(dto);
                    var entryName = $"payslip-{SanitizeFilePart(dto.EmployeeCode)}-{run.Year}-{run.Month:00}.pdf";
                    var entry = zip.CreateEntry(entryName, CompressionLevel.Fastest);
                    await using var entryStream = entry.Open();
                    await entryStream.WriteAsync(pdf, ct);
                }
            }

            return (ms.ToArray(), $"payslips-{run.Year}-{run.Month:00}.zip");
        }

        private static string SanitizeFilePart(string input)
        {
            var invalid = Path.GetInvalidFileNameChars();
            return new string(input.Select(c => invalid.Contains(c) ? '_' : c).ToArray());
        }

        private int RequireUserId()
        {
            if (int.TryParse(_currentUser.UserId, out var id) && id > 0)
                return id;
            throw new UnauthorizedException("User identity is required.");
        }
    }
}
