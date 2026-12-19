using System.Collections.Concurrent;
using System.Text.Json;
using Application.Common;
using Application.DTOs.Payroll;
using Application.Exceptions;
using Application.Interfaces;
using Application.Payroll;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Payroll
{
    public class PayrollRunService : IPayrollRunService
    {
        internal static readonly JsonSerializerOptions JsonOpts = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        private readonly HRPayrollDbContext _db;
        private readonly PayrollInputLoader _loader;
        private readonly IPayrollCalculationService _calculator;
        private readonly ICurrentUserService _currentUser;
        private readonly INotificationService _notifications;
        private readonly IFinanceIntegrationService _finance;

        public PayrollRunService(
            HRPayrollDbContext db,
            PayrollInputLoader loader,
            IPayrollCalculationService calculator,
            ICurrentUserService currentUser,
            INotificationService notifications,
            IFinanceIntegrationService finance)
        {
            _finance = finance;
            _db = db;
            _loader = loader;
            _calculator = calculator;
            _currentUser = currentUser;
            _notifications = notifications;
        }

        public async Task<PagedResult<PayrollRunDto>> GetPagedAsync(PayrollRunQuery query, CancellationToken ct = default)
        {
            var q = _db.PayrollRuns.AsNoTracking().AsQueryable();
            if (query.Year.HasValue) q = q.Where(r => r.Year == query.Year.Value);
            if (query.Status.HasValue) q = q.Where(r => r.Status == query.Status.Value);

            q = q.OrderByDescending(r => r.Year).ThenByDescending(r => r.Month).ThenByDescending(r => r.Id);

            return await q.Select(r => new PayrollRunDto
            {
                Id = r.Id,
                Year = r.Year,
                Month = r.Month,
                Status = r.Status,
                RunDate = r.RunDate,
                RunByUserId = r.RunByUserId,
                Notes = r.Notes,
                EmployeeCount = r.EmployeeCount,
                TotalGross = r.TotalGross,
                TotalNet = r.TotalNet,
                FinalizedAt = r.FinalizedAt,
                FinalizedBy = r.FinalizedBy,
                    ErpSyncStatus = r.ErpSyncStatus,
                    ErpVoucherNumber = r.ErpVoucherNumber,
                    ErpDisbursementRef = r.ErpDisbursementRef,
                    ErpPaymentReference = r.ErpPaymentReference
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<PayrollRunDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var r = await _db.PayrollRuns.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(PayrollRun), id);

            return MapRun(r);
        }

        public async Task<PagedResult<PayrollDetailRowDto>> GetDetailsPagedAsync(
            int runId,
            PayrollRunDetailsQuery query,
            CancellationToken ct = default)
        {
            if (!await _db.PayrollRuns.AsNoTracking().AnyAsync(r => r.Id == runId, ct))
                throw new NotFoundException(nameof(PayrollRun), runId);

            var q = _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.Employee).ThenInclude(e => e.Department)
                .Where(d => d.PayrollRunId == runId);

            if (query.DepartmentId.HasValue)
                q = q.Where(d => d.Employee.DepartmentId == query.DepartmentId.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(d =>
                    d.Employee.EmployeeCode.ToLower().Contains(s)
                    || (d.Employee.FirstName + " " + d.Employee.LastName).ToLower().Contains(s));
            }

            q = q.OrderBy(d => d.Employee.EmployeeCode);

            return await q.Select(d => new PayrollDetailRowDto
            {
                Id = d.Id,
                PayrollRunId = d.PayrollRunId,
                EmployeeId = d.EmployeeId,
                EmployeeCode = d.Employee.EmployeeCode,
                EmployeeName = d.Employee.FirstName + " " + d.Employee.LastName,
                DepartmentName = d.Employee.Department != null ? d.Employee.Department.Name : string.Empty,
                BasicSalary = d.BasicSalary,
                TotalAllowances = d.TotalAllowances,
                OvertimeAmount = d.OvertimeAmount,
                GrossSalary = d.GrossSalary,
                AllDeductionsTotal = d.TotalDeductions + d.TotalFundsEmployee + d.EOBI + d.SESSI + d.LoanDeduction + d.AdvanceDeduction,
                NetSalary = d.NetSalary,
                PresentDays = d.PresentDays,
                AbsentDays = d.AbsentDays,
                LateDays = d.LateDays,
                OvertimeHours = d.OvertimeHours
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<PayrollRunDto> CreateProvisionalAsync(CreatePayrollRunDto dto, CancellationToken ct = default)
        {
            if (dto.Year < 2000 || dto.Year > 2100)
                throw new ValidationException("Year must be between 2000 and 2100.");
            if (dto.Month < 1 || dto.Month > 12)
                throw new ValidationException("Month must be between 1 and 12.");

            var effectiveCompanyId = _currentUser.CompanyId
                ?? await _db.Companies.AsNoTracking().OrderBy(c => c.Id).Select(c => (int?)c.Id).FirstOrDefaultAsync(ct);

            var existingRun = await _db.PayrollRuns
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Year == dto.Year && r.Month == dto.Month && r.CompanyId == effectiveCompanyId, ct);

            if (existingRun is not null)
            {
                if (existingRun.Status == PayrollRunStatus.Final)
                    throw new ConflictException($"Payroll for {dto.Year}-{dto.Month:00} is already finalized.");
                throw new ConflictException($"A provisional payroll run already exists for {dto.Year}-{dto.Month:00}. Delete the provisional run first.");
            }

            var loaded = await _loader.BuildContextsAsync(dto.Year, dto.Month, null, null, ct, effectiveCompanyId);
            if (loaded.Count == 0)
                throw new ValidationException("No eligible active employees found for this payroll period.");

            var bag = new ConcurrentBag<PayrollDetail>();
            var options = new ParallelOptions { MaxDegreeOfParallelism = 10, CancellationToken = ct };

            await Parallel.ForEachAsync(loaded, options, (item, _) =>
            {
                var computed = _calculator.Calculate(item.Context);
                var breakdown = PayrollBreakdown.FromContext(computed);

                var detail = new PayrollDetail
                {
                    EmployeeId = item.Employee.Id,
                    BasicSalary = computed.BasicSalary,
                    TotalAllowances = computed.TotalAllowances,
                    TotalDeductions = computed.TotalDeductions,
                    TotalFundsEmployee = computed.FundEmployee,
                    TotalFundsEmployer = computed.FundEmployer,
                    OvertimeAmount = computed.OvertimeAmount,
                    AbsentDeduction = computed.AbsentDeduction,
                    LateDeduction = computed.LateDeduction,
                    LoanDeduction = computed.LoanDeduction,
                    AdvanceDeduction = computed.AdvanceDeduction,
                    EOBI = computed.EobiEmployee,
                    SESSI = computed.Sessi,
                    GrossSalary = computed.Gross,
                    NetSalary = computed.Net,
                    PresentDays = computed.PresentDays,
                    AbsentDays = computed.Attendance.AbsentCount,
                    LateDays = computed.Attendance.LateCount,
                    OvertimeHours = computed.PayableOtHours,
                    BreakdownJson = JsonSerializer.Serialize(breakdown, JsonOpts)
                };

                bag.Add(detail);
                return ValueTask.CompletedTask;
            });

            var detailList = bag.OrderBy(d => d.EmployeeId).ToList();

            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                var run = new PayrollRun
                {
                    Year = dto.Year,
                    Month = dto.Month,
                    Status = PayrollRunStatus.Provisional,
                    CompanyId = effectiveCompanyId,
                    RunDate = DateTime.UtcNow,
                    RunByUserId = _currentUser.Email ?? _currentUser.UserName ?? _currentUser.UserId ?? "system",
                    Notes = dto.Notes?.Trim(),
                    EmployeeCount = detailList.Count,
                    TotalGross = detailList.Sum(d => d.GrossSalary),
                    TotalNet = detailList.Sum(d => d.NetSalary),
                    PayrollRunDetails = detailList
                };

                await _db.PayrollRuns.AddAsync(run, ct);
                await _db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);

                return MapRun(run);
            }
            catch
            {
                await tx.RollbackAsync(ct);
                throw;
            }
        }

        public async Task<PayrollRunDto> FinalizeAsync(int id, CancellationToken ct = default)
        {
            var run = await _db.PayrollRuns.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException(nameof(PayrollRun), id);

            if (run.Status != PayrollRunStatus.Provisional)
                throw new ValidationException("Only a Provisional payroll run can be finalized.");

            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                var details = await _db.PayrollDetails
                    .Include(d => d.Employee)
                    .Where(d => d.PayrollRunId == run.Id)
                    .ToListAsync(ct);

                var installmentIds = new List<int>();
                var advanceIds = new List<int>();
                var encashIds = new List<int>();

                foreach (var d in details)
                {
                    if (string.IsNullOrWhiteSpace(d.BreakdownJson)) continue;
                    var breakdown = JsonSerializer.Deserialize<PayrollBreakdown>(d.BreakdownJson, JsonOpts);
                    if (breakdown is null) continue;

                    if (breakdown.LoanInstallmentId.HasValue)
                        installmentIds.Add(breakdown.LoanInstallmentId.Value);
                    if (breakdown.AdvanceIds.Count > 0)
                        advanceIds.AddRange(breakdown.AdvanceIds);
                    if (breakdown.LeaveEncashIds.Count > 0)
                        encashIds.AddRange(breakdown.LeaveEncashIds);
                }

                if (installmentIds.Count > 0)
                {
                    var distinctInstIds = installmentIds.Distinct().ToList();
                    var installments = await _db.LoanInstallments
                        .Include(i => i.Loan)
                        .Where(i => distinctInstIds.Contains(i.Id) && !i.IsPaid && !i.IsWaived)
                        .ToListAsync(ct);

                    var now = DateTime.UtcNow;
                    foreach (var inst in installments)
                    {
                        inst.IsPaid = true;
                        inst.PaidDate = now;
                        inst.Loan.RemainingInstallments = Math.Max(0, inst.Loan.RemainingInstallments - 1);
                        inst.Loan.RemainingBalance = Math.Max(0m, inst.Loan.RemainingBalance - inst.Amount);

                        if (inst.Loan.RemainingInstallments == 0 || inst.Loan.RemainingBalance <= 0m)
                        {
                            inst.Loan.RemainingBalance = 0m;
                            inst.Loan.RemainingInstallments = 0;
                            inst.Loan.Status = LoanStatus.Closed;
                        }
                    }
                }

                if (advanceIds.Count > 0)
                {
                    var distinctAdvIds = advanceIds.Distinct().ToList();
                    var advs = await _db.Advances
                        .Where(a => distinctAdvIds.Contains(a.Id) && !a.IsRecovered)
                        .ToListAsync(ct);

                    foreach (var adv in advs)
                    {
                        adv.IsRecovered = true;
                        adv.Status = AdvanceStatus.Recovered;
                    }
                }

                if (encashIds.Count > 0)
                {
                    var distinctEncIds = encashIds.Distinct().ToList();
                    var encs = await _db.LeaveEncashes
                        .Where(e => distinctEncIds.Contains(e.Id) && !e.IsPaid)
                        .ToListAsync(ct);

                    foreach (var enc in encs)
                    {
                        enc.IsPaid = true;
                        enc.PayrollRunId = run.Id;
                    }
                }

                run.Status = PayrollRunStatus.Final;
                run.FinalizedAt = DateTime.UtcNow;
                run.FinalizedBy = _currentUser.Email ?? _currentUser.UserName ?? _currentUser.UserId ?? "system";

                foreach (var d in details)
                {
                    if (d.Employee?.UserId is int uid && uid > 0)
                    {
                        await _notifications.QueueForUserAsync(
                            uid,
                            "Payslip Available",
                            $"Your payslip for {run.Month:00}/{run.Year} is ready to view and download.",
                            "Payroll",
                            "/my/payslips",
                            ct);
                    }
                }

                await _db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);

                // Outbox + optional ERP push. Never throws: finalizing payroll must work standalone/offline.
                await _finance.PublishPayrollRunFinalizedAsync(run.Id, ct);
                return MapRun(run);
            }
            catch
            {
                await tx.RollbackAsync(ct);
                throw;
            }
        }

        public async Task DeleteProvisionalAsync(int id, CancellationToken ct = default)
        {
            var run = await _db.PayrollRuns.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException(nameof(PayrollRun), id);

            if (run.Status != PayrollRunStatus.Provisional)
                throw new ValidationException("Finalized payroll runs cannot be deleted.");

            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                await _db.PayrollDetails.Where(d => d.PayrollRunId == id).ExecuteDeleteAsync(ct);
                run.IsDeleted = true;
                await _db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);
            }
            catch
            {
                await tx.RollbackAsync(ct);
                throw;
            }
        }

        public async Task<PayslipDto> SimulateAsync(SimulatePayrollDto dto, CancellationToken ct = default)
        {
            if (dto.Year < 2000 || dto.Year > 2100)
                throw new ValidationException("Year must be between 2000 and 2100.");
            if (dto.Month < 1 || dto.Month > 12)
                throw new ValidationException("Month must be between 1 and 12.");

            if (!await _db.Employees.AsNoTracking().AnyAsync(e => e.Id == dto.EmployeeId, ct))
                throw new NotFoundException(nameof(Employee), dto.EmployeeId);

            var loaded = await _loader.BuildContextsAsync(
                dto.Year,
                dto.Month,
                new[] { dto.EmployeeId },
                dto.BasicSalaryOverride,
                ct);

            if (loaded.Count == 0)
                throw new ValidationException("Employee is not eligible or not active for the requested month.");

            var ctx = _calculator.Calculate(loaded[0].Context);
            var company = await _db.Companies.AsNoTracking().OrderBy(c => c.Id).FirstOrDefaultAsync(ct);

            return PayslipAssembler.FromContext(
                loaded[0].Employee,
                dto.Year,
                dto.Month,
                ctx,
                company?.Name ?? "Enterprise HRM",
                company?.Address);
        }

        private static PayrollRunDto MapRun(PayrollRun r) => new()
        {
            Id = r.Id,
            Year = r.Year,
            Month = r.Month,
            Status = r.Status,
            RunDate = r.RunDate,
            RunByUserId = r.RunByUserId,
            Notes = r.Notes,
            EmployeeCount = r.EmployeeCount,
            TotalGross = r.TotalGross,
            TotalNet = r.TotalNet,
            FinalizedAt = r.FinalizedAt,
            FinalizedBy = r.FinalizedBy,
                    ErpSyncStatus = r.ErpSyncStatus,
                    ErpVoucherNumber = r.ErpVoucherNumber,
                    ErpDisbursementRef = r.ErpDisbursementRef,
                    ErpPaymentReference = r.ErpPaymentReference
        };
    }
}
