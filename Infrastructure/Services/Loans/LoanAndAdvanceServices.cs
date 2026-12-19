using Application.Calculators;
using Application.Common;
using Application.DTOs.Hierarchy;
using Application.DTOs.Loans;
using Application.Exceptions;
using Application.Interfaces;
using Application.Security;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Loans
{
    public class LoanService : ILoanService
    {
        private readonly HRPayrollDbContext _db;
        private readonly INotificationService _notifications;
        private readonly IFinanceIntegrationService _finance;
        private readonly ICurrentUserService _currentUser;

        public LoanService(
            HRPayrollDbContext db,
            INotificationService notifications,
            IFinanceIntegrationService finance,
            ICurrentUserService currentUser)
        {
            _db = db;
            _notifications = notifications;
            _finance = finance;
            _currentUser = currentUser;
        }

        public async Task<PagedResult<LoanListDto>> GetPagedAsync(LoanQuery query, CancellationToken ct = default)
        {
            var q = _db.Loans
                .AsNoTracking()
                .Include(l => l.Employee).ThenInclude(e => e.Department)
                .AsQueryable();

            if (query.EmployeeId.HasValue)
                q = q.Where(l => l.EmployeeId == query.EmployeeId.Value);
            if (query.DepartmentId.HasValue)
                q = q.Where(l => l.Employee.DepartmentId == query.DepartmentId.Value);
            if (query.Status.HasValue)
                q = q.Where(l => l.Status == query.Status.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(l =>
                    l.Employee.EmployeeCode.ToLower().Contains(s)
                    || (l.Employee.FirstName + " " + l.Employee.LastName).ToLower().Contains(s));
            }

            q = q.OrderByDescending(l => l.IssueDate).ThenByDescending(l => l.Id);

            return await q.Select(l => new LoanListDto
            {
                Id = l.Id,
                EmployeeId = l.EmployeeId,
                EmployeeCode = l.Employee.EmployeeCode,
                EmployeeName = l.Employee.FirstName + " " + l.Employee.LastName,
                DepartmentName = l.Employee.Department != null ? l.Employee.Department.Name : string.Empty,
                LoanAmount = l.LoanAmount,
                RemainingBalance = l.RemainingBalance,
                TotalInstallments = l.TotalInstallments,
                RemainingInstallments = l.RemainingInstallments,
                InstallmentAmount = l.InstallmentAmount,
                IssueDate = l.IssueDate,
                EndDate = l.EndDate,
                Status = l.Status,
                Notes = l.Notes,
                    ErpSyncStatus = l.ErpSyncStatus,
                    ErpVoucherNumber = l.ErpVoucherNumber,
                    ErpDisbursementRef = l.ErpDisbursementRef,
                    ErpPaymentReference = l.ErpPaymentReference
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<LoanDetailDto> GetByIdAsync(int id, CancellationToken ct = default)
        {
            var loan = await _db.Loans
                .AsNoTracking()
                .Include(l => l.Employee).ThenInclude(e => e.Department)
                .Include(l => l.Installments)
                .FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException(nameof(Loan), id);

            return new LoanDetailDto
            {
                Id = loan.Id,
                EmployeeId = loan.EmployeeId,
                EmployeeCode = loan.Employee.EmployeeCode,
                EmployeeName = $"{loan.Employee.FirstName} {loan.Employee.LastName}".Trim(),
                DepartmentName = loan.Employee.Department?.Name ?? string.Empty,
                LoanAmount = loan.LoanAmount,
                RemainingBalance = loan.RemainingBalance,
                TotalInstallments = loan.TotalInstallments,
                RemainingInstallments = loan.RemainingInstallments,
                InstallmentAmount = loan.InstallmentAmount,
                IssueDate = loan.IssueDate,
                EndDate = loan.EndDate,
                Status = loan.Status,
                Notes = loan.Notes,
                    ErpSyncStatus = loan.ErpSyncStatus,
                    ErpVoucherNumber = loan.ErpVoucherNumber,
                    ErpDisbursementRef = loan.ErpDisbursementRef,
                    ErpPaymentReference = loan.ErpPaymentReference,
                Installments = loan.Installments
                    .OrderBy(i => i.InstallmentNumber)
                    .Select(i => new LoanInstallmentDto
                    {
                        Id = i.Id,
                        InstallmentNumber = i.InstallmentNumber,
                        DueDate = i.DueDate,
                        Amount = i.Amount,
                        IsPaid = i.IsPaid,
                        IsWaived = i.IsWaived,
                        PaidDate = i.PaidDate
                    }).ToList()
            };
        }

        public async Task<List<LoanListDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AsNoTracking().AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException(nameof(Employee), employeeId);

            return await _db.Loans
                .AsNoTracking()
                .Include(l => l.Employee).ThenInclude(e => e.Department)
                .Where(l => l.EmployeeId == employeeId)
                .OrderByDescending(l => l.IssueDate)
                .Select(l => new LoanListDto
                {
                    Id = l.Id,
                    EmployeeId = l.EmployeeId,
                    EmployeeCode = l.Employee.EmployeeCode,
                    EmployeeName = l.Employee.FirstName + " " + l.Employee.LastName,
                    DepartmentName = l.Employee.Department != null ? l.Employee.Department.Name : string.Empty,
                    LoanAmount = l.LoanAmount,
                    RemainingBalance = l.RemainingBalance,
                    TotalInstallments = l.TotalInstallments,
                    RemainingInstallments = l.RemainingInstallments,
                    InstallmentAmount = l.InstallmentAmount,
                    IssueDate = l.IssueDate,
                    EndDate = l.EndDate,
                    Status = l.Status,
                    Notes = l.Notes,
                    ErpSyncStatus = l.ErpSyncStatus,
                    ErpVoucherNumber = l.ErpVoucherNumber,
                    ErpDisbursementRef = l.ErpDisbursementRef,
                    ErpPaymentReference = l.ErpPaymentReference
                })
                .ToListAsync(ct);
        }

        public async Task<List<LoanListDto>> GetMyLoansAsync(CancellationToken ct = default)
        {
            if (!int.TryParse(_currentUser.UserId, out var userId) || userId <= 0)
                throw new UnauthorizedException("User identity is required.");

            var empId = await _db.Employees
                .AsNoTracking()
                .Where(e => e.UserId == userId)
                .Select(e => (int?)e.Id)
                .FirstOrDefaultAsync(ct)
                ?? await _db.Users
                    .AsNoTracking()
                    .Where(u => u.Id == userId)
                    .Select(u => u.EmployeeId)
                    .FirstOrDefaultAsync(ct);

            if (!empId.HasValue)
                return new List<LoanListDto>();

            var exists = await _db.Employees.AsNoTracking().AnyAsync(e => e.Id == empId.Value, ct);
            if (!exists)
                return new List<LoanListDto>();

            return await GetByEmployeeAsync(empId.Value, ct);
        }

        public async Task<LoanDetailDto> CreateAsync(CreateLoanDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == dto.EmployeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), dto.EmployeeId);

            if (await _db.Loans.AnyAsync(l => l.EmployeeId == dto.EmployeeId && l.Status == LoanStatus.Active, ct))
                throw new ConflictException("Employee already has an active loan. Close it before issuing a new one.");

            var schedule = InstallmentScheduleGenerator.Generate(dto.LoanAmount, dto.TotalInstallments, dto.FirstDueDate);

            var loan = new Loan
            {
                EmployeeId = emp.Id,
                LoanAmount = dto.LoanAmount,
                RemainingBalance = dto.LoanAmount,
                TotalInstallments = dto.TotalInstallments,
                RemainingInstallments = dto.TotalInstallments,
                InstallmentAmount = schedule[0].Amount,
                IssueDate = dto.IssueDate.Date,
                EndDate = schedule[^1].DueDate,
                Status = LoanStatus.Active,
                Notes = dto.Notes?.Trim()
            };

            foreach (var s in schedule)
            {
                loan.Installments.Add(new LoanInstallment
                {
                    InstallmentNumber = s.Number,
                    DueDate = s.DueDate,
                    Amount = s.Amount,
                    IsPaid = false,
                    IsWaived = false
                });
            }

            await _db.Loans.AddAsync(loan, ct);

            if (emp.UserId.HasValue)
            {
                await _notifications.QueueForUserAsync(
                    emp.UserId.Value,
                    "Loan Issued",
                    $"A loan of {dto.LoanAmount:N2} over {dto.TotalInstallments} installment(s) has been issued to your account.",
                    "Loan",
                    "/loans",
                    ct);
            }

            await _db.SaveChangesAsync(ct);
            await _finance.PublishLoanIssuedAsync(loan.Id, ct);
            return await GetByIdAsync(loan.Id, ct);
        }

        public async Task<LoanDetailDto> PayNextInstallmentAsync(int id, CancellationToken ct = default)
        {
            var loan = await _db.Loans
                .Include(l => l.Installments)
                .FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException(nameof(Loan), id);

            if (loan.Status != LoanStatus.Active)
                throw new ValidationException($"Loan #{id} is already {loan.Status}.");

            var next = loan.Installments
                .Where(i => !i.IsPaid && !i.IsWaived)
                .OrderBy(i => i.InstallmentNumber)
                .FirstOrDefault()
                ?? throw new ValidationException("No pending installments remain on this loan.");

            next.IsPaid = true;
            next.PaidDate = DateTime.UtcNow;

            loan.RemainingInstallments = Math.Max(0, loan.RemainingInstallments - 1);
            loan.RemainingBalance = Math.Max(0m, loan.RemainingBalance - next.Amount);

            if (loan.RemainingInstallments == 0 || loan.RemainingBalance <= 0m)
            {
                loan.RemainingBalance = 0m;
                loan.RemainingInstallments = 0;
                loan.Status = LoanStatus.Closed;
            }

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(loan.Id, ct);
        }

        public async Task<LoanDetailDto> EarlyCloseAsync(int id, EarlyCloseLoanDto? dto, CancellationToken ct = default)
        {
            var loan = await _db.Loans
                .Include(l => l.Installments)
                .FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException(nameof(Loan), id);

            if (loan.Status != LoanStatus.Active)
                throw new ValidationException($"Loan #{id} is already {loan.Status}.");

            foreach (var inst in loan.Installments.Where(i => !i.IsPaid && !i.IsWaived))
            {
                inst.IsWaived = true;
            }

            loan.RemainingBalance = 0m;
            loan.RemainingInstallments = 0;
            loan.Status = LoanStatus.EarlyClosed;
            loan.EndDate = DateTime.UtcNow.Date;
            if (!string.IsNullOrWhiteSpace(dto?.Notes))
            {
                loan.Notes = string.IsNullOrWhiteSpace(loan.Notes)
                    ? $"Early closure: {dto.Notes.Trim()}"
                    : $"{loan.Notes} | Early closure: {dto.Notes.Trim()}";
            }

            await _db.SaveChangesAsync(ct);
            return await GetByIdAsync(loan.Id, ct);
        }
    }

    public class AdvanceService : IAdvanceService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ICurrentUserService _currentUser;
        private readonly IPermissionService _permissions;
        private readonly IHierarchyService _hierarchy;
        private readonly INotificationService _notifications;
        private readonly IFinanceIntegrationService _finance;

        public AdvanceService(
            HRPayrollDbContext db,
            ICurrentUserService currentUser,
            IPermissionService permissions,
            IHierarchyService hierarchy,
            INotificationService notifications,
            IFinanceIntegrationService finance)
        {
            _db = db;
            _currentUser = currentUser;
            _permissions = permissions;
            _hierarchy = hierarchy;
            _notifications = notifications;
            _finance = finance;
        }

        public async Task<PagedResult<AdvanceDto>> GetPagedAsync(AdvanceQuery query, CancellationToken ct = default)
        {
            var q = BaseQuery();
            q = ApplyFilters(q, query);
            q = q.OrderByDescending(a => a.RequestDate).ThenByDescending(a => a.Id);
            return await ProjectAndPageAsync(q, query.Page, query.PageSize, ct);
        }

        public async Task<PagedResult<AdvanceDto>> GetMyAdvancesAsync(AdvanceQuery query, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var empId = await _db.Employees.AsNoTracking().Where(e => e.UserId == userId).Select(e => (int?)e.Id).FirstOrDefaultAsync(ct);
            if (!empId.HasValue)
                return PagedResult<AdvanceDto>.Create(new List<AdvanceDto>(), 0, query.Page, query.PageSize);

            query.EmployeeId = empId.Value;
            return await GetPagedAsync(query, ct);
        }

        public async Task<PagedResult<AdvanceDto>> GetPendingApprovalsAsync(AdvanceQuery query, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var hasManage = await _permissions.HasPermissionAsync(userId, Permissions.AdvancesManage, ct);
            var q = BaseQuery().Where(a => a.Status == AdvanceStatus.Pending);

            if (!hasManage)
            {
                var callerEmpId = await _db.Employees.AsNoTracking().Where(e => e.UserId == userId).Select(e => (int?)e.Id).FirstOrDefaultAsync(ct);
                if (!callerEmpId.HasValue)
                    return PagedResult<AdvanceDto>.Create(new List<AdvanceDto>(), 0, query.Page, query.PageSize);

                var reports = await _hierarchy.GetAllReportsAsync(callerEmpId.Value, ct);
                var reportIds = reports.Select(r => r.Id).ToHashSet();
                if (reportIds.Count == 0)
                    return PagedResult<AdvanceDto>.Create(new List<AdvanceDto>(), 0, query.Page, query.PageSize);

                q = q.Where(a => reportIds.Contains(a.EmployeeId));
            }

            q = ApplyFilters(q, query);
            q = q.OrderByDescending(a => a.RequestDate).ThenByDescending(a => a.Id);
            return await ProjectAndPageAsync(q, query.Page, query.PageSize, ct);
        }

        public async Task<List<AdvanceDto>> GetByEmployeeAsync(int employeeId, CancellationToken ct = default)
        {
            if (!await _db.Employees.AsNoTracking().AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException(nameof(Employee), employeeId);

            var paged = await ProjectAndPageAsync(
                BaseQuery().Where(a => a.EmployeeId == employeeId).OrderByDescending(a => a.RequestDate),
                1, 100, ct);
            return paged.Items;
        }

        public async Task<AdvanceDto> RequestAsync(RequestAdvanceDto dto, CancellationToken ct = default)
        {
            var emp = await ResolveTargetEmployeeAsync(dto.EmployeeId, ct);

            var recoveryMonth = new DateTime(dto.RecoveryMonth.Year, dto.RecoveryMonth.Month, 1);
            var now = DateTime.UtcNow;
            var currentMonth = new DateTime(now.Year, now.Month, 1);
            if (recoveryMonth <= currentMonth)
                throw new ValidationException("Recovery month must be strictly after the current month.");

            var hasOpen = await _db.Advances.AnyAsync(a =>
                a.EmployeeId == emp.Id
                && (a.Status == AdvanceStatus.Pending || (a.Status == AdvanceStatus.Approved && !a.IsRecovered)), ct);

            if (hasOpen)
                throw new ConflictException("Employee already has a pending or unrecovered salary advance.");

            var activeRule = await _db.AdvanceRules
                .AsNoTracking()
                .Where(r => r.IsActive)
                .OrderByDescending(r => r.Id)
                .FirstOrDefaultAsync(ct);

            if (activeRule is not null)
            {
                int serviceMonths = (now.Year - emp.JoiningDate.Year) * 12 + (now.Month - emp.JoiningDate.Month)
                    - (now.Day < emp.JoiningDate.Day ? 1 : 0);

                if (serviceMonths < activeRule.MinServiceMonths)
                    throw new ValidationException($"Minimum {activeRule.MinServiceMonths} month(s) of service required to request an advance (current: {Math.Max(0, serviceMonths)} month(s)).");

                int countThisYear = await _db.Advances.CountAsync(a =>
                    a.EmployeeId == emp.Id
                    && a.RequestDate.Year == now.Year
                    && a.Status != AdvanceStatus.Rejected, ct);

                if (countThisYear >= activeRule.MaxAdvancesPerYear)
                    throw new ValidationException($"Annual advance limit reached ({activeRule.MaxAdvancesPerYear} advance(s) per year).");
            }

            var gradeRule = await _db.GradeAdvances
                .AsNoTracking()
                .FirstOrDefaultAsync(g => g.GradeId == emp.GradeId, ct);

            if (gradeRule is not null)
            {
                decimal percentCap = Math.Round(emp.BasicSalary * (gradeRule.MaxPercentOfBasic / 100m), 2, MidpointRounding.AwayFromZero);
                decimal ceiling = gradeRule.MaxAmount > 0 ? Math.Min(gradeRule.MaxAmount, percentCap) : percentCap;
                if (dto.Amount > ceiling)
                    throw new ValidationException($"Requested amount ({dto.Amount:N2}) exceeds grade advance limit of {ceiling:N2}.");
            }

            var entity = new Advance
            {
                EmployeeId = emp.Id,
                Amount = dto.Amount,
                RequestDate = now,
                Status = AdvanceStatus.Pending,
                RecoveryMonth = recoveryMonth,
                IsRecovered = false,
                Reason = dto.Reason?.Trim()
            };

            await _db.Advances.AddAsync(entity, ct);

            if (emp.ReportingManagerId.HasValue)
            {
                await _notifications.QueueForEmployeeAsync(
                    emp.ReportingManagerId.Value,
                    "New Advance Request",
                    $"{emp.FirstName} {emp.LastName} requested an advance of {dto.Amount:N2} (recovery {recoveryMonth:MMM yyyy}).",
                    "Advance",
                    "/advances",
                    ct);
            }

            await _db.SaveChangesAsync(ct);
            var paged = await ProjectAndPageAsync(BaseQuery().Where(a => a.Id == entity.Id), 1, 1, ct);
            return paged.Items[0];
        }

        public async Task<AdvanceDto> ApproveAsync(int id, CancellationToken ct = default)
        {
            var approverUserId = RequireUserId();
            var adv = await _db.Advances
                .Include(a => a.Employee)
                .FirstOrDefaultAsync(a => a.Id == id, ct)
                ?? throw new NotFoundException(nameof(Advance), id);

            if (adv.Status != AdvanceStatus.Pending)
                throw new ValidationException($"Only pending advances can be approved (current status: {adv.Status}).");

            var allowed = await _hierarchy.CanApproveAsync(approverUserId, adv.EmployeeId, ApprovalType.Advance, ct);
            if (!allowed)
                throw new UnauthorizedApprovalException("You are not authorized to approve advances for this employee.");

            adv.Status = AdvanceStatus.Approved;
            adv.ApprovedById = approverUserId;

            if (adv.Employee.UserId.HasValue)
            {
                await _notifications.QueueForUserAsync(
                    adv.Employee.UserId.Value,
                    "Advance Approved",
                    $"Your advance request of {adv.Amount:N2} for recovery in {adv.RecoveryMonth:MMM yyyy} was approved.",
                    "Advance",
                    "/advances",
                    ct);
            }

            await _db.SaveChangesAsync(ct);
            await _finance.PublishAdvanceApprovedAsync(adv.Id, ct);
            var paged = await ProjectAndPageAsync(BaseQuery().Where(a => a.Id == adv.Id), 1, 1, ct);
            return paged.Items[0];
        }

        public async Task<AdvanceDto> RejectAsync(int id, AdvanceActionDto dto, CancellationToken ct = default)
        {
            var approverUserId = RequireUserId();
            var adv = await _db.Advances
                .Include(a => a.Employee)
                .FirstOrDefaultAsync(a => a.Id == id, ct)
                ?? throw new NotFoundException(nameof(Advance), id);

            if (adv.Status != AdvanceStatus.Pending)
                throw new ValidationException($"Only pending advances can be rejected (current status: {adv.Status}).");

            var allowed = await _hierarchy.CanApproveAsync(approverUserId, adv.EmployeeId, ApprovalType.Advance, ct);
            if (!allowed)
                throw new UnauthorizedApprovalException("You are not authorized to reject advances for this employee.");

            adv.Status = AdvanceStatus.Rejected;
            adv.ApprovedById = approverUserId;
            adv.RejectionReason = string.IsNullOrWhiteSpace(dto?.RejectionReason) ? "Rejected by approver." : dto.RejectionReason.Trim();

            if (adv.Employee.UserId.HasValue)
            {
                await _notifications.QueueForUserAsync(
                    adv.Employee.UserId.Value,
                    "Advance Rejected",
                    $"Your advance request of {adv.Amount:N2} was rejected: {adv.RejectionReason}",
                    "Advance",
                    "/advances",
                    ct);
            }

            await _db.SaveChangesAsync(ct);
            var paged = await ProjectAndPageAsync(BaseQuery().Where(a => a.Id == adv.Id), 1, 1, ct);
            return paged.Items[0];
        }

        private async Task<Employee> ResolveTargetEmployeeAsync(int? requestedEmployeeId, CancellationToken ct)
        {
            var userId = RequireUserId();
            var selfEmp = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == userId, ct);

            if (!requestedEmployeeId.HasValue)
                return selfEmp ?? throw new ValidationException("Your user account is not linked to an employee profile.");

            if (selfEmp is not null && selfEmp.Id == requestedEmployeeId.Value)
                return selfEmp;

            var hasManage = await _permissions.HasPermissionAsync(userId, Permissions.AdvancesManage, ct);
            if (!hasManage)
                throw new UnauthorizedException("You can only request advances for yourself.");

            return await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == requestedEmployeeId.Value, ct)
                ?? throw new NotFoundException(nameof(Employee), requestedEmployeeId.Value);
        }

        private IQueryable<Advance> BaseQuery() =>
            _db.Advances.AsNoTracking().Include(a => a.Employee).ThenInclude(e => e.Department);

        private static IQueryable<Advance> ApplyFilters(IQueryable<Advance> q, AdvanceQuery query)
        {
            if (query.EmployeeId.HasValue)
                q = q.Where(a => a.EmployeeId == query.EmployeeId.Value);
            if (query.DepartmentId.HasValue)
                q = q.Where(a => a.Employee.DepartmentId == query.DepartmentId.Value);
            if (query.Status.HasValue)
                q = q.Where(a => a.Status == query.Status.Value);
            if (query.Year.HasValue)
                q = q.Where(a => a.RecoveryMonth.Year == query.Year.Value);
            if (query.Month.HasValue)
                q = q.Where(a => a.RecoveryMonth.Month == query.Month.Value);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(a =>
                    a.Employee.EmployeeCode.ToLower().Contains(s)
                    || (a.Employee.FirstName + " " + a.Employee.LastName).ToLower().Contains(s));
            }
            return q;
        }

        private async Task<PagedResult<AdvanceDto>> ProjectAndPageAsync(
            IQueryable<Advance> q,
            int page,
            int pageSize,
            CancellationToken ct)
        {
            var paged = await q.Select(a => new AdvanceDto
            {
                Id = a.Id,
                EmployeeId = a.EmployeeId,
                EmployeeCode = a.Employee.EmployeeCode,
                EmployeeName = a.Employee.FirstName + " " + a.Employee.LastName,
                DepartmentName = a.Employee.Department != null ? a.Employee.Department.Name : string.Empty,
                Amount = a.Amount,
                RequestDate = a.RequestDate,
                Status = a.Status,
                RecoveryMonth = a.RecoveryMonth,
                ApprovedById = a.ApprovedById,
                IsRecovered = a.IsRecovered,
                Reason = a.Reason,
                RejectionReason = a.RejectionReason,
                    ErpSyncStatus = a.ErpSyncStatus,
                    ErpVoucherNumber = a.ErpVoucherNumber,
                    ErpDisbursementRef = a.ErpDisbursementRef,
                    ErpPaymentReference = a.ErpPaymentReference
            }).ToPagedResultAsync(page, pageSize, ct);

            var approverIds = paged.Items.Where(x => x.ApprovedById > 0).Select(x => x.ApprovedById).Distinct().ToList();
            if (approverIds.Count > 0)
            {
                var names = await _db.Users.AsNoTracking()
                    .Where(u => approverIds.Contains(u.Id))
                    .ToDictionaryAsync(u => u.Id, u => u.FullName, ct);
                foreach (var item in paged.Items)
                {
                    if (item.ApprovedById > 0 && names.TryGetValue(item.ApprovedById, out var name))
                        item.ApprovedByName = name;
                }
            }

            return paged;
        }

        private int RequireUserId()
        {
            if (int.TryParse(_currentUser.UserId, out var id) && id > 0)
                return id;
            throw new UnauthorizedException("User identity is required.");
        }
    }

    public class AdvanceRuleService : IAdvanceRuleService
    {
        private readonly HRPayrollDbContext _db;

        public AdvanceRuleService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<AdvanceRuleDto>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.AdvanceRules
                .AsNoTracking()
                .OrderByDescending(r => r.Id)
                .Select(r => new AdvanceRuleDto
                {
                    Id = r.Id,
                    MinServiceMonths = r.MinServiceMonths,
                    MaxAdvancesPerYear = r.MaxAdvancesPerYear,
                    IsActive = r.IsActive
                })
                .ToListAsync(ct);
        }

        public async Task<AdvanceRuleDto> SaveAsync(SaveAdvanceRuleDto dto, int? id = null, CancellationToken ct = default)
        {
            AdvanceRule entity;
            if (id.HasValue)
            {
                entity = await _db.AdvanceRules.FirstOrDefaultAsync(r => r.Id == id.Value, ct)
                    ?? throw new NotFoundException(nameof(AdvanceRule), id.Value);
                entity.MinServiceMonths = dto.MinServiceMonths;
                entity.MaxAdvancesPerYear = dto.MaxAdvancesPerYear;
                entity.IsActive = dto.IsActive;
            }
            else
            {
                entity = new AdvanceRule
                {
                    MinServiceMonths = dto.MinServiceMonths,
                    MaxAdvancesPerYear = dto.MaxAdvancesPerYear,
                    IsActive = dto.IsActive
                };
                await _db.AdvanceRules.AddAsync(entity, ct);
            }

            await _db.SaveChangesAsync(ct);
            return new AdvanceRuleDto
            {
                Id = entity.Id,
                MinServiceMonths = entity.MinServiceMonths,
                MaxAdvancesPerYear = entity.MaxAdvancesPerYear,
                IsActive = entity.IsActive
            };
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.AdvanceRules.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException(nameof(AdvanceRule), id);
            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }
    }

    public class GradeAdvanceService : IGradeAdvanceService
    {
        private readonly HRPayrollDbContext _db;

        public GradeAdvanceService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<GradeAdvanceDto>> GetAllAsync(int? gradeId, CancellationToken ct = default)
        {
            var q = _db.GradeAdvances.AsNoTracking().Include(g => g.Grade).AsQueryable();
            if (gradeId.HasValue)
                q = q.Where(g => g.GradeId == gradeId.Value);

            return await q.OrderBy(g => g.Grade.Name)
                .Select(g => new GradeAdvanceDto
                {
                    Id = g.Id,
                    GradeId = g.GradeId,
                    GradeName = g.Grade.Name,
                    MaxAmount = g.MaxAmount,
                    MaxPercentOfBasic = g.MaxPercentOfBasic
                })
                .ToListAsync(ct);
        }

        public async Task<GradeAdvanceDto> CreateAsync(SaveGradeAdvanceDto dto, CancellationToken ct = default)
        {
            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);

            if (await _db.GradeAdvances.AnyAsync(g => g.GradeId == dto.GradeId, ct))
                throw new ConflictException($"Grade advance ceiling for '{grade.Name}' already exists.");

            var entity = new GradeAdvance
            {
                GradeId = dto.GradeId,
                MaxAmount = dto.MaxAmount,
                MaxPercentOfBasic = dto.MaxPercentOfBasic
            };
            await _db.GradeAdvances.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new GradeAdvanceDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                MaxAmount = entity.MaxAmount,
                MaxPercentOfBasic = entity.MaxPercentOfBasic
            };
        }

        public async Task<GradeAdvanceDto> UpdateAsync(int id, SaveGradeAdvanceDto dto, CancellationToken ct = default)
        {
            var entity = await _db.GradeAdvances.FirstOrDefaultAsync(g => g.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeAdvance), id);

            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);

            if (await _db.GradeAdvances.AnyAsync(g => g.GradeId == dto.GradeId && g.Id != id, ct))
                throw new ConflictException($"Grade advance ceiling for '{grade.Name}' already exists.");

            entity.GradeId = dto.GradeId;
            entity.MaxAmount = dto.MaxAmount;
            entity.MaxPercentOfBasic = dto.MaxPercentOfBasic;
            await _db.SaveChangesAsync(ct);

            return new GradeAdvanceDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                MaxAmount = entity.MaxAmount,
                MaxPercentOfBasic = entity.MaxPercentOfBasic
            };
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.GradeAdvances.FirstOrDefaultAsync(g => g.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeAdvance), id);

            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }
    }
}
