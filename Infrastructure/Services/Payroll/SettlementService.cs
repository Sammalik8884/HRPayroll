using Application.Common;
using Application.DTOs.Payroll;
using Application.Exceptions;
using Application.Interfaces;
using Application.Payroll;
using Domain.Entities;
using Domain.Enums;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Payroll
{
    public class SettlementService : ISettlementService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;
        private readonly ILeaveService _leaveService;
        private readonly IPdfService _pdf;
        private readonly IFinanceIntegrationService _finance;

        public SettlementService(
            HRPayrollDbContext db,
            ISettingsService settings,
            ILeaveService leaveService,
            IPdfService pdf,
            IFinanceIntegrationService finance)
        {
            _finance = finance;
            _db = db;
            _settings = settings;
            _leaveService = leaveService;
            _pdf = pdf;
        }

        public async Task<PagedResult<SettlementDto>> GetPagedAsync(SettlementQuery query, CancellationToken ct = default)
        {
            var q = _db.Settlements
                .AsNoTracking()
                .Include(s => s.Employee).ThenInclude(e => e.Department)
                .AsQueryable();

            if (query.IsFinal.HasValue)
                q = q.Where(s => s.IsFinal == query.IsFinal.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(x =>
                    x.Employee.EmployeeCode.ToLower().Contains(s)
                    || (x.Employee.FirstName + " " + x.Employee.LastName).ToLower().Contains(s)
                    || x.SeparationType.ToLower().Contains(s));
            }

            q = q.OrderByDescending(s => s.SettlementDate).ThenByDescending(s => s.Id);

            return await q.Select(s => new SettlementDto
            {
                Id = s.Id,
                EmployeeId = s.EmployeeId,
                EmployeeCode = s.Employee.EmployeeCode,
                EmployeeName = s.Employee.FirstName + " " + s.Employee.LastName,
                DepartmentName = s.Employee.Department != null ? s.Employee.Department.Name : string.Empty,
                SettlementDate = s.SettlementDate,
                LastWorkingDate = s.LastWorkingDate,
                SeparationType = s.SeparationType,
                YearsOfService = s.YearsOfService,
                GratuityAmount = s.GraduityAmount,
                LeaveEncashmentAmount = s.LeaveEncashmentAmount,
                PendingSalary = s.PendingSalary,
                OutstandingLoan = s.OutstandingLoan,
                AdvanceRecovery = s.AdvanceRecovery,
                OtherDeductions = s.OtherDeductions,
                NetSettlement = s.NetSettlement,
                IsFinal = s.IsFinal,
                Notes = s.Notes,
                    ErpSyncStatus = s.ErpSyncStatus,
                    ErpVoucherNumber = s.ErpVoucherNumber,
                    ErpDisbursementRef = s.ErpDisbursementRef,
                    ErpPaymentReference = s.ErpPaymentReference
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<SettlementDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var s = await _db.Settlements
                .AsNoTracking()
                .Include(x => x.Employee).ThenInclude(e => e.Department)
                .FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Settlement), id);

            return MapDto(s);
        }

        public async Task<SettlementPreviewDto> CalculatePreviewAsync(CalculateSettlementDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Include(e => e.Grade)
                .FirstOrDefaultAsync(e => e.Id == dto.EmployeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), dto.EmployeeId);

            var lwd = dto.LastWorkingDate.Date;

            decimal daysBasis = await _settings.GetDecimalAsync("Payroll.DaysBasis", 30m, ct);
            if (daysBasis <= 0m) daysBasis = 30m;
            decimal gratuityDaysPerYear = await _settings.GetDecimalAsync("Gratuity.DaysPerYear", 30m, ct);
            decimal gratuityMinYears = await _settings.GetDecimalAsync("Gratuity.MinYears", 1m, ct);

            var balance = await _leaveService.GetBalanceAsync(emp.Id, lwd.Year, ct);
            decimal paidLeaveRemaining = balance.Balances.Where(b => b.IsPaid).Sum(b => b.Remaining);

            bool hasFinalRunForLwdMonth = await _db.PayrollRuns.AnyAsync(r =>
                r.Year == lwd.Year && r.Month == lwd.Month && r.Status == PayrollRunStatus.Final, ct);

            decimal pendingSalaryDays = hasFinalRunForLwdMonth
                ? 0m
                : Math.Min(lwd.Day, daysBasis);

            decimal outstandingLoan = await _db.Loans
                .AsNoTracking()
                .Where(l => l.EmployeeId == emp.Id && l.Status == LoanStatus.Active)
                .SumAsync(l => (decimal?)l.RemainingBalance, ct) ?? 0m;

            decimal advanceRecovery = await _db.Advances
                .AsNoTracking()
                .Where(a => a.EmployeeId == emp.Id && a.Status == AdvanceStatus.Approved && !a.IsRecovered)
                .SumAsync(a => (decimal?)a.Amount, ct) ?? 0m;

            var calc = SettlementCalculator.Calculate(
                emp.BasicSalary,
                daysBasis,
                emp.JoiningDate,
                lwd,
                gratuityDaysPerYear,
                gratuityMinYears,
                paidLeaveRemaining,
                pendingSalaryDays,
                outstandingLoan,
                advanceRecovery,
                dto.OtherDeductions);

            return new SettlementPreviewDto
            {
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                DepartmentName = emp.Department?.Name ?? string.Empty,
                GradeName = emp.Grade?.Name ?? string.Empty,
                JoiningDate = emp.JoiningDate,
                LastWorkingDate = lwd,
                SeparationType = dto.SeparationType.Trim(),
                BasicSalary = emp.BasicSalary,
                YearsOfService = calc.YearsOfService,
                PaidLeaveBalanceDays = paidLeaveRemaining,
                PendingSalaryDays = pendingSalaryDays,
                GratuityAmount = calc.GratuityAmount,
                LeaveEncashmentAmount = calc.LeaveEncashmentAmount,
                PendingSalary = calc.PendingSalary,
                OutstandingLoan = calc.OutstandingLoan,
                AdvanceRecovery = calc.AdvanceRecovery,
                OtherDeductions = calc.OtherDeductions,
                NetSettlement = calc.NetSettlement,
                Notes = dto.Notes?.Trim()
            };
        }

        public async Task<SettlementDto> CreateDraftAsync(CalculateSettlementDto dto, CancellationToken ct = default)
        {
            if (await _db.Settlements.AnyAsync(s => s.EmployeeId == dto.EmployeeId, ct))
                throw new ConflictException("A settlement record already exists for this employee.");

            var preview = await CalculatePreviewAsync(dto, ct);

            var entity = new Settlement
            {
                EmployeeId = preview.EmployeeId,
                SettlementDate = DateTime.UtcNow.Date,
                LastWorkingDate = preview.LastWorkingDate,
                SeparationType = preview.SeparationType,
                YearsOfService = preview.YearsOfService,
                GraduityAmount = preview.GratuityAmount,
                LeaveEncashmentAmount = preview.LeaveEncashmentAmount,
                PendingSalary = preview.PendingSalary,
                OutstandingLoan = preview.OutstandingLoan,
                AdvanceRecovery = preview.AdvanceRecovery,
                OtherDeductions = preview.OtherDeductions,
                NetSettlement = preview.NetSettlement,
                Notes = preview.Notes,
                IsFinal = false
            };

            await _db.Settlements.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return await GetByIdAsync(entity.Id, ct);
        }

        public async Task<SettlementDto> FinalizeAsync(int id, CancellationToken ct = default)
        {
            var settlement = await _db.Settlements
                .Include(s => s.Employee)
                .FirstOrDefaultAsync(s => s.Id == id, ct)
                ?? throw new NotFoundException(nameof(Settlement), id);

            if (settlement.IsFinal)
                throw new ValidationException("Settlement is already finalized.");

            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                settlement.IsFinal = true;

                var activeLoans = await _db.Loans
                    .Include(l => l.Installments)
                    .Where(l => l.EmployeeId == settlement.EmployeeId && l.Status == LoanStatus.Active)
                    .ToListAsync(ct);

                foreach (var loan in activeLoans)
                {
                    foreach (var inst in loan.Installments.Where(i => !i.IsPaid && !i.IsWaived))
                    {
                        inst.IsWaived = true;
                    }
                    loan.RemainingBalance = 0m;
                    loan.RemainingInstallments = 0;
                    loan.Status = LoanStatus.EarlyClosed;
                    loan.EndDate = settlement.LastWorkingDate.Date;
                }

                var openAdvances = await _db.Advances
                    .Where(a => a.EmployeeId == settlement.EmployeeId
                        && a.Status == AdvanceStatus.Approved
                        && !a.IsRecovered)
                    .ToListAsync(ct);

                foreach (var adv in openAdvances)
                {
                    adv.IsRecovered = true;
                    adv.Status = AdvanceStatus.Recovered;
                }

                settlement.Employee.IsActive = false;
                if (string.Equals(settlement.SeparationType, "Termination", StringComparison.OrdinalIgnoreCase))
                {
                    settlement.Employee.TerminationDate = settlement.LastWorkingDate.Date;
                }
                else
                {
                    settlement.Employee.ResignationDate = settlement.LastWorkingDate.Date;
                }

                await _db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);

                await _finance.PublishSettlementFinalizedAsync(settlement.Id, ct);
                return await GetByIdAsync(settlement.Id, ct);
            }
            catch
            {
                await tx.RollbackAsync(ct);
                throw;
            }
        }

        public async Task DeleteDraftAsync(int id, CancellationToken ct = default)
        {
            var settlement = await _db.Settlements.FirstOrDefaultAsync(s => s.Id == id, ct)
                ?? throw new NotFoundException(nameof(Settlement), id);

            if (settlement.IsFinal)
                throw new ValidationException("Finalized settlements cannot be deleted.");

            settlement.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }

        public async Task<(byte[] Bytes, string FileName)> DownloadPdfAsync(int id, CancellationToken ct = default)
        {
            var dto = await GetByIdAsync(id, ct);
            var company = await _db.Companies.AsNoTracking().OrderBy(c => c.Id).FirstOrDefaultAsync(ct);
            var bytes = _pdf.GenerateSettlementLetterPdf(dto, company?.Name ?? "Enterprise HRM", company?.Address);
            var safeCode = new string(dto.EmployeeCode.Select(c => Path.GetInvalidFileNameChars().Contains(c) ? '_' : c).ToArray());
            return (bytes, $"settlement-{safeCode}.pdf");
        }

        private static SettlementDto MapDto(Settlement s) => new()
        {
            Id = s.Id,
            EmployeeId = s.EmployeeId,
            EmployeeCode = s.Employee.EmployeeCode,
            EmployeeName = $"{s.Employee.FirstName} {s.Employee.LastName}".Trim(),
            DepartmentName = s.Employee.Department?.Name ?? string.Empty,
            SettlementDate = s.SettlementDate,
            LastWorkingDate = s.LastWorkingDate,
            SeparationType = s.SeparationType,
            YearsOfService = s.YearsOfService,
            GratuityAmount = s.GraduityAmount,
            LeaveEncashmentAmount = s.LeaveEncashmentAmount,
            PendingSalary = s.PendingSalary,
            OutstandingLoan = s.OutstandingLoan,
            AdvanceRecovery = s.AdvanceRecovery,
            OtherDeductions = s.OtherDeductions,
            NetSettlement = s.NetSettlement,
            IsFinal = s.IsFinal,
            Notes = s.Notes,
                    ErpSyncStatus = s.ErpSyncStatus,
                    ErpVoucherNumber = s.ErpVoucherNumber,
                    ErpDisbursementRef = s.ErpDisbursementRef,
                    ErpPaymentReference = s.ErpPaymentReference
        };
    }
}
