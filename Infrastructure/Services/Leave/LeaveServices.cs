using Application.Calculators;
using Application.Common;
using Application.DTOs.Hierarchy;
using Application.DTOs.Leave;
using Application.Exceptions;
using Application.Interfaces;
using Application.Security;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Leave
{
    public class GradeLeaveService : IGradeLeaveService
    {
        private readonly HRPayrollDbContext _db;

        public GradeLeaveService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<GradeLeaveDto>> GetAllAsync(int? gradeId, CancellationToken ct = default)
        {
            var q = _db.GradeLeaves.AsNoTracking().AsQueryable();
            if (gradeId.HasValue)
                q = q.Where(gl => gl.GradeId == gradeId.Value);

            var rows = await q.OrderBy(gl => gl.GradeId).ThenBy(gl => gl.LeaveTypeId).ToListAsync(ct);
            var gradeNames = await _db.Grades.AsNoTracking().ToDictionaryAsync(g => g.Id, g => g.Name, ct);
            var types = await _db.LeaveTypes.AsNoTracking().ToDictionaryAsync(lt => lt.Id, ct);

            return rows.Select(gl =>
            {
                types.TryGetValue(gl.LeaveTypeId, out var lt);
                return new GradeLeaveDto
                {
                    Id = gl.Id,
                    GradeId = gl.GradeId,
                    GradeName = gradeNames.GetValueOrDefault(gl.GradeId, $"Grade #{gl.GradeId}"),
                    LeaveTypeId = gl.LeaveTypeId,
                    LeaveTypeName = lt?.Name ?? $"Leave #{gl.LeaveTypeId}",
                    IsPaid = lt?.IsPaid ?? true,
                    AnnualQuota = gl.AnnualQuota
                };
            }).ToList();
        }

        public async Task<GradeLeaveDto> CreateAsync(SaveGradeLeaveDto dto, CancellationToken ct = default)
        {
            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var lt = await _db.LeaveTypes.AsNoTracking().FirstOrDefaultAsync(l => l.Id == dto.LeaveTypeId, ct)
                ?? throw new NotFoundException(nameof(LeaveType), dto.LeaveTypeId);

            if (await _db.GradeLeaves.AnyAsync(gl => gl.GradeId == dto.GradeId && gl.LeaveTypeId == dto.LeaveTypeId, ct))
                throw new ConflictException($"Leave quota for grade '{grade.Name}' and leave type '{lt.Name}' already exists.");

            var entity = new GradeLeave
            {
                GradeId = dto.GradeId,
                LeaveTypeId = dto.LeaveTypeId,
                AnnualQuota = dto.AnnualQuota
            };
            await _db.GradeLeaves.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new GradeLeaveDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                LeaveTypeId = lt.Id,
                LeaveTypeName = lt.Name,
                IsPaid = lt.IsPaid,
                AnnualQuota = entity.AnnualQuota
            };
        }

        public async Task<GradeLeaveDto> UpdateAsync(int id, SaveGradeLeaveDto dto, CancellationToken ct = default)
        {
            var entity = await _db.GradeLeaves.FirstOrDefaultAsync(gl => gl.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeLeave), id);

            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var lt = await _db.LeaveTypes.AsNoTracking().FirstOrDefaultAsync(l => l.Id == dto.LeaveTypeId, ct)
                ?? throw new NotFoundException(nameof(LeaveType), dto.LeaveTypeId);

            if (await _db.GradeLeaves.AnyAsync(gl => gl.GradeId == dto.GradeId && gl.LeaveTypeId == dto.LeaveTypeId && gl.Id != id, ct))
                throw new ConflictException($"Leave quota for grade '{grade.Name}' and leave type '{lt.Name}' already exists.");

            entity.GradeId = dto.GradeId;
            entity.LeaveTypeId = dto.LeaveTypeId;
            entity.AnnualQuota = dto.AnnualQuota;
            await _db.SaveChangesAsync(ct);

            return new GradeLeaveDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                LeaveTypeId = lt.Id,
                LeaveTypeName = lt.Name,
                IsPaid = lt.IsPaid,
                AnnualQuota = entity.AnnualQuota
            };
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.GradeLeaves.FirstOrDefaultAsync(gl => gl.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeLeave), id);

            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }
    }

    public class LeaveService : ILeaveService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ICurrentUserService _currentUser;
        private readonly IPermissionService _permissions;
        private readonly IHierarchyService _hierarchy;
        private readonly IWorkCalendarService _calendar;
        private readonly INotificationService _notifications;

        public LeaveService(
            HRPayrollDbContext db,
            ICurrentUserService currentUser,
            IPermissionService permissions,
            IHierarchyService hierarchy,
            IWorkCalendarService calendar,
            INotificationService notifications)
        {
            _db = db;
            _currentUser = currentUser;
            _permissions = permissions;
            _hierarchy = hierarchy;
            _calendar = calendar;
            _notifications = notifications;
        }

        public async Task<PagedResult<EmployeeLeaveDto>> GetPagedAsync(LeaveQuery query, CancellationToken ct = default)
        {
            var q = BaseLeaveQuery();
            q = ApplyFilters(q, query);
            q = ApplySort(q, query);
            return await ProjectAndPageAsync(q, query.Page, query.PageSize, ct);
        }

        public async Task<PagedResult<EmployeeLeaveDto>> GetMyLeavesAsync(LeaveQuery query, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var empId = await _db.Employees
                .AsNoTracking()
                .Where(e => e.UserId == userId)
                .Select(e => (int?)e.Id)
                .FirstOrDefaultAsync(ct);

            if (!empId.HasValue)
                return PagedResult<EmployeeLeaveDto>.Create(new List<EmployeeLeaveDto>(), 0, query.Page, query.PageSize);

            query.EmployeeId = empId.Value;
            return await GetPagedAsync(query, ct);
        }

        public async Task<PagedResult<EmployeeLeaveDto>> GetPendingApprovalsAsync(LeaveQuery query, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var hasManage = await _permissions.HasPermissionAsync(userId, Permissions.LeaveManage, ct);

            var q = BaseLeaveQuery().Where(l => l.Status == LeaveStatus.Pending);

            if (!hasManage)
            {
                var callerEmpId = await _db.Employees
                    .AsNoTracking()
                    .Where(e => e.UserId == userId)
                    .Select(e => (int?)e.Id)
                    .FirstOrDefaultAsync(ct);

                if (!callerEmpId.HasValue)
                    return PagedResult<EmployeeLeaveDto>.Create(new List<EmployeeLeaveDto>(), 0, query.Page, query.PageSize);

                var reports = await _hierarchy.GetAllReportsAsync(callerEmpId.Value, ct);
                var reportIds = reports.Select(r => r.Id).ToHashSet();
                if (reportIds.Count == 0)
                    return PagedResult<EmployeeLeaveDto>.Create(new List<EmployeeLeaveDto>(), 0, query.Page, query.PageSize);

                q = q.Where(l => reportIds.Contains(l.EmployeeId));
            }

            q = ApplyFilters(q, query);
            q = q.OrderBy(l => l.StartDate).ThenByDescending(l => l.CreatedAt);
            return await ProjectAndPageAsync(q, query.Page, query.PageSize, ct);
        }

        public async Task<LeaveBalanceResponseDto> GetBalanceAsync(int employeeId, int? year, CancellationToken ct = default)
        {
            var emp = await _db.Employees
                .AsNoTracking()
                .FirstOrDefaultAsync(e => e.Id == employeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), employeeId);

            int targetYear = year ?? DateTime.UtcNow.Year;
            var balances = await ComputeBalanceItemsAsync(emp.Id, emp.GradeId, targetYear, ct);

            return new LeaveBalanceResponseDto
            {
                EmployeeId = emp.Id,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                Year = targetYear,
                Balances = balances
            };
        }

        public async Task<LeaveBalanceResponseDto> GetMyBalanceAsync(int? year, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var emp = await _db.Employees
                .AsNoTracking()
                .FirstOrDefaultAsync(e => e.UserId == userId, ct)
                ?? throw new ValidationException("Your user account is not linked to an employee profile.");

            return await GetBalanceAsync(emp.Id, year, ct);
        }

        public async Task<EmployeeLeaveDto> ApplyAsync(ApplyLeaveDto dto, CancellationToken ct = default)
        {
            var emp = await ResolveTargetEmployeeAsync(dto.EmployeeId, ct);
            var leaveType = await _db.LeaveTypes.AsNoTracking().FirstOrDefaultAsync(lt => lt.Id == dto.LeaveTypeId, ct)
                ?? throw new NotFoundException(nameof(LeaveType), dto.LeaveTypeId);

            var start = dto.StartDate.Date;
            var end = dto.EndDate.Date;

            var (weekends, holidays) = await _calendar.GetCalendarAsync(start, end, ct);
            var totalDays = BusinessDayCalculator.CountBusinessDays(start, end, dto.IsHalfDay, weekends, holidays.Keys.ToHashSet());
            if (totalDays <= 0m)
                throw new ValidationException("The selected date range contains no working days (weekends/holidays only).");

            var hasOverlap = await _db.EmployeeLeaves.AnyAsync(l =>
                l.EmployeeId == emp.Id
                && l.Status != LeaveStatus.Rejected
                && l.Status != LeaveStatus.Cancelled
                && l.StartDate <= end
                && l.EndDate >= start, ct);

            if (hasOverlap)
                throw new ConflictException("Employee already has an overlapping pending or approved leave request in this date range.");

            var balanceItems = await ComputeBalanceItemsAsync(emp.Id, emp.GradeId, start.Year, ct);
            var item = balanceItems.FirstOrDefault(b => b.LeaveTypeId == leaveType.Id);
            bool hasQuotaConfigured = await _db.GradeLeaves.AnyAsync(
                gl => gl.GradeId == emp.GradeId && gl.LeaveTypeId == leaveType.Id, ct);

            // Unpaid leave with no GradeLeave cap is unrestricted; paid/configured leave types enforce balance.
            if (leaveType.IsPaid || hasQuotaConfigured)
            {
                decimal remaining = item?.Remaining ?? 0m;
                if (remaining < totalDays)
                    throw new InsufficientLeaveBalanceException(leaveType.Name, totalDays, remaining);
            }

            var entity = new EmployeeLeave
            {
                EmployeeId = emp.Id,
                LeaveTypeId = leaveType.Id,
                StartDate = start,
                EndDate = end,
                TotalDays = totalDays,
                IsHalfDay = dto.IsHalfDay,
                HalfDaySession = dto.IsHalfDay ? (string.IsNullOrWhiteSpace(dto.HalfDaySession) ? "Morning" : dto.HalfDaySession.Trim()) : null,
                Reason = dto.Reason?.Trim(),
                Status = LeaveStatus.Pending
            };

            await _db.EmployeeLeaves.AddAsync(entity, ct);

            // Notify reporting manager if linked to a user.
            if (emp.ReportingManagerId.HasValue)
            {
                await _notifications.QueueForEmployeeAsync(
                    emp.ReportingManagerId.Value,
                    "New Leave Request",
                    $"{emp.FirstName} {emp.LastName} requested {totalDays:0.##} day(s) of {leaveType.Name} ({start:dd MMM} - {end:dd MMM}).",
                    "Leave",
                    "/leaves",
                    ct);
            }

            await _db.SaveChangesAsync(ct);
            return await GetSingleDtoAsync(entity.Id, ct);
        }

        public async Task<EmployeeLeaveDto> ApproveAsync(int id, CancellationToken ct = default)
        {
            var approverUserId = RequireUserId();
            var leave = await _db.EmployeeLeaves
                .Include(l => l.Employee)
                .Include(l => l.LeaveType)
                .FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException(nameof(EmployeeLeave), id);

            if (leave.Status != LeaveStatus.Pending)
                throw new ValidationException($"Only pending leave requests can be approved (current status: {leave.Status}).");

            var allowed = await _hierarchy.CanApproveAsync(approverUserId, leave.EmployeeId, ApprovalType.Leave, ct);
            if (!allowed)
                throw new UnauthorizedApprovalException("You are not authorized to approve leave requests for this employee.");

            // Re-verify balance before finalizing approval if paid/configured
            bool hasQuotaConfigured = await _db.GradeLeaves.AnyAsync(
                gl => gl.GradeId == leave.Employee.GradeId && gl.LeaveTypeId == leave.LeaveTypeId, ct);
            if (leave.LeaveType.IsPaid || hasQuotaConfigured)
            {
                var balances = await ComputeBalanceItemsAsync(leave.EmployeeId, leave.Employee.GradeId, leave.StartDate.Year, ct, excludePendingLeaveId: leave.Id);
                var remaining = balances.FirstOrDefault(b => b.LeaveTypeId == leave.LeaveTypeId)?.Remaining ?? 0m;
                if (remaining < leave.TotalDays)
                    throw new InsufficientLeaveBalanceException(leave.LeaveType.Name, leave.TotalDays, remaining);
            }

            leave.Status = LeaveStatus.Approved;
            leave.ApprovedById = approverUserId;
            leave.ActionedAt = DateTime.UtcNow;

            // Convert existing Absent attendance records inside the leave range to Leave.
            if (!leave.IsHalfDay)
            {
                var absentRows = await _db.Attendances
                    .Where(a => a.EmployeeId == leave.EmployeeId
                        && a.AttendanceDate >= leave.StartDate.Date
                        && a.AttendanceDate <= leave.EndDate.Date
                        && a.Status == AttendanceStatus.Absent)
                    .ToListAsync(ct);

                foreach (var row in absentRows)
                {
                    row.Status = AttendanceStatus.Leave;
                    row.Remarks = $"Approved leave: {leave.LeaveType.Name}";
                }
            }

            if (leave.Employee.UserId.HasValue)
            {
                await _notifications.QueueForUserAsync(
                    leave.Employee.UserId.Value,
                    "Leave Request Approved",
                    $"Your {leave.LeaveType.Name} request ({leave.StartDate:dd MMM yyyy} - {leave.EndDate:dd MMM yyyy}) was approved.",
                    "Leave",
                    "/leaves",
                    ct);
            }

            await _db.SaveChangesAsync(ct);
            return await GetSingleDtoAsync(leave.Id, ct);
        }

        public async Task<EmployeeLeaveDto> RejectAsync(int id, LeaveActionDto dto, CancellationToken ct = default)
        {
            var approverUserId = RequireUserId();
            var leave = await _db.EmployeeLeaves
                .Include(l => l.Employee)
                .Include(l => l.LeaveType)
                .FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException(nameof(EmployeeLeave), id);

            if (leave.Status != LeaveStatus.Pending)
                throw new ValidationException($"Only pending leave requests can be rejected (current status: {leave.Status}).");

            var allowed = await _hierarchy.CanApproveAsync(approverUserId, leave.EmployeeId, ApprovalType.Leave, ct);
            if (!allowed)
                throw new UnauthorizedApprovalException("You are not authorized to reject leave requests for this employee.");

            leave.Status = LeaveStatus.Rejected;
            leave.ApprovedById = approverUserId;
            leave.ActionedAt = DateTime.UtcNow;
            leave.RejectionReason = string.IsNullOrWhiteSpace(dto?.RejectionReason) ? "Rejected by approver." : dto.RejectionReason.Trim();

            if (leave.Employee.UserId.HasValue)
            {
                await _notifications.QueueForUserAsync(
                    leave.Employee.UserId.Value,
                    "Leave Request Rejected",
                    $"Your {leave.LeaveType.Name} request ({leave.StartDate:dd MMM yyyy} - {leave.EndDate:dd MMM yyyy}) was rejected: {leave.RejectionReason}",
                    "Leave",
                    "/leaves",
                    ct);
            }

            await _db.SaveChangesAsync(ct);
            return await GetSingleDtoAsync(leave.Id, ct);
        }

        public async Task<EmployeeLeaveDto> CancelAsync(int id, CancellationToken ct = default)
        {
            var callerUserId = RequireUserId();
            var leave = await _db.EmployeeLeaves
                .Include(l => l.Employee)
                .FirstOrDefaultAsync(l => l.Id == id, ct)
                ?? throw new NotFoundException(nameof(EmployeeLeave), id);

            var hasManage = await _permissions.HasPermissionAsync(callerUserId, Permissions.LeaveManage, ct);
            if (!hasManage && leave.Employee.UserId != callerUserId)
                throw new UnauthorizedException("You can only cancel your own leave requests.");

            if (leave.Status is LeaveStatus.Rejected or LeaveStatus.Cancelled)
                throw new ValidationException($"Leave request with status {leave.Status} cannot be cancelled.");

            var wasApproved = leave.Status == LeaveStatus.Approved;
            leave.Status = LeaveStatus.Cancelled;
            leave.ActionedAt = DateTime.UtcNow;

            if (wasApproved && !leave.IsHalfDay)
            {
                var convertedRows = await _db.Attendances
                    .Where(a => a.EmployeeId == leave.EmployeeId
                        && a.AttendanceDate >= leave.StartDate.Date
                        && a.AttendanceDate <= leave.EndDate.Date
                        && a.Status == AttendanceStatus.Leave
                        && a.TimeIn == null
                        && a.TimeOut == null)
                    .ToListAsync(ct);

                foreach (var row in convertedRows)
                {
                    row.Status = AttendanceStatus.Absent;
                    row.Remarks = "Reverted from cancelled leave";
                }
            }

            await _db.SaveChangesAsync(ct);
            return await GetSingleDtoAsync(leave.Id, ct);
        }

        private async Task<List<LeaveBalanceItemDto>> ComputeBalanceItemsAsync(
            int employeeId,
            int gradeId,
            int year,
            CancellationToken ct,
            int? excludePendingLeaveId = null)
        {
            var leaveTypes = await _db.LeaveTypes.AsNoTracking().OrderBy(lt => lt.Name).ToListAsync(ct);
            var gradeQuotas = await _db.GradeLeaves
                .AsNoTracking()
                .Where(gl => gl.GradeId == gradeId)
                .ToDictionaryAsync(gl => gl.LeaveTypeId, gl => gl.AnnualQuota, ct);

            var carried = await _db.LeaveForwards
                .AsNoTracking()
                .Where(lf => lf.EmployeeId == employeeId && lf.ToYear.Year == year)
                .GroupBy(lf => lf.LeaveTypeId)
                .Select(g => new { LeaveTypeId = g.Key, Days = g.Sum(x => x.CarriedDays) })
                .ToDictionaryAsync(x => x.LeaveTypeId, x => x.Days, ct);

            var leaves = await _db.EmployeeLeaves
                .AsNoTracking()
                .Where(l => l.EmployeeId == employeeId
                    && l.StartDate.Year == year
                    && (l.Status == LeaveStatus.Approved || l.Status == LeaveStatus.Pending))
                .ToListAsync(ct);

            var encashed = await _db.LeaveEncashes
                .AsNoTracking()
                .Where(le => le.EmployeeId == employeeId && le.EncashDate.Year == year)
                .GroupBy(le => le.LeaveTypeId)
                .Select(g => new { LeaveTypeId = g.Key, Days = g.Sum(x => x.Days) })
                .ToDictionaryAsync(x => x.LeaveTypeId, x => x.Days, ct);

            return leaveTypes.Select(lt =>
            {
                decimal quota = gradeQuotas.GetValueOrDefault(lt.Id, 0m);
                decimal cf = carried.GetValueOrDefault(lt.Id, 0m);
                decimal entitled = quota + cf;
                decimal used = leaves.Where(l => l.LeaveTypeId == lt.Id && l.Status == LeaveStatus.Approved).Sum(l => l.TotalDays);
                decimal pending = leaves.Where(l => l.LeaveTypeId == lt.Id && l.Status == LeaveStatus.Pending && l.Id != excludePendingLeaveId).Sum(l => l.TotalDays);
                decimal enc = encashed.GetValueOrDefault(lt.Id, 0m);
                decimal remaining = Math.Max(0m, entitled - used - pending - enc);

                return new LeaveBalanceItemDto
                {
                    LeaveTypeId = lt.Id,
                    LeaveTypeName = lt.Name,
                    IsPaid = lt.IsPaid,
                    IsCarryForwardable = lt.IsCarryForwardable,
                    MaxCarryForwardDays = lt.MaxCarryForwardDays,
                    AnnualQuota = quota,
                    CarriedForward = cf,
                    TotalEntitled = entitled,
                    Used = used,
                    Pending = pending,
                    Encashed = enc,
                    Remaining = remaining
                };
            }).ToList();
        }

        private async Task<Employee> ResolveTargetEmployeeAsync(int? requestedEmployeeId, CancellationToken ct)
        {
            var userId = RequireUserId();
            var selfEmp = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == userId, ct);

            if (!requestedEmployeeId.HasValue)
            {
                return selfEmp ?? throw new ValidationException("Your user account is not linked to an employee profile.");
            }

            if (selfEmp is not null && selfEmp.Id == requestedEmployeeId.Value)
                return selfEmp;

            var hasManage = await _permissions.HasPermissionAsync(userId, Permissions.LeaveManage, ct);
            if (!hasManage)
                throw new UnauthorizedException("You can only submit leave requests for yourself.");

            return await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == requestedEmployeeId.Value, ct)
                ?? throw new NotFoundException(nameof(Employee), requestedEmployeeId.Value);
        }

        private IQueryable<EmployeeLeave> BaseLeaveQuery() =>
            _db.EmployeeLeaves
                .AsNoTracking()
                .Include(l => l.Employee).ThenInclude(e => e.Department)
                .Include(l => l.LeaveType);

        private static IQueryable<EmployeeLeave> ApplyFilters(IQueryable<EmployeeLeave> q, LeaveQuery query)
        {
            if (query.EmployeeId.HasValue)
                q = q.Where(l => l.EmployeeId == query.EmployeeId.Value);
            if (query.DepartmentId.HasValue)
                q = q.Where(l => l.Employee.DepartmentId == query.DepartmentId.Value);
            if (query.LeaveTypeId.HasValue)
                q = q.Where(l => l.LeaveTypeId == query.LeaveTypeId.Value);
            if (query.Status.HasValue)
                q = q.Where(l => l.Status == query.Status.Value);
            if (query.Year.HasValue)
                q = q.Where(l => l.StartDate.Year == query.Year.Value);
            if (query.FromDate.HasValue)
            {
                var f = query.FromDate.Value.Date;
                q = q.Where(l => l.EndDate >= f);
            }
            if (query.ToDate.HasValue)
            {
                var t = query.ToDate.Value.Date;
                q = q.Where(l => l.StartDate <= t);
            }
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(l =>
                    l.Employee.EmployeeCode.ToLower().Contains(s)
                    || (l.Employee.FirstName + " " + l.Employee.LastName).ToLower().Contains(s)
                    || l.LeaveType.Name.ToLower().Contains(s));
            }
            return q;
        }

        private static IQueryable<EmployeeLeave> ApplySort(IQueryable<EmployeeLeave> q, LeaveQuery query) =>
            query.SortBy?.ToLowerInvariant() switch
            {
                "startdate" => query.SortDesc ? q.OrderByDescending(l => l.StartDate) : q.OrderBy(l => l.StartDate),
                "status" => query.SortDesc ? q.OrderByDescending(l => l.Status) : q.OrderBy(l => l.Status),
                _ => q.OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            };

        private async Task<PagedResult<EmployeeLeaveDto>> ProjectAndPageAsync(
            IQueryable<EmployeeLeave> q,
            int page,
            int pageSize,
            CancellationToken ct)
        {
            var paged = await q.Select(l => new EmployeeLeaveDto
            {
                Id = l.Id,
                EmployeeId = l.EmployeeId,
                EmployeeCode = l.Employee.EmployeeCode,
                EmployeeName = l.Employee.FirstName + " " + l.Employee.LastName,
                DepartmentName = l.Employee.Department != null ? l.Employee.Department.Name : string.Empty,
                LeaveTypeId = l.LeaveTypeId,
                LeaveTypeName = l.LeaveType.Name,
                IsPaid = l.LeaveType.IsPaid,
                StartDate = l.StartDate,
                EndDate = l.EndDate,
                TotalDays = l.TotalDays,
                IsHalfDay = l.IsHalfDay,
                HalfDaySession = l.HalfDaySession,
                Reason = l.Reason,
                Status = l.Status,
                ApprovedById = l.ApprovedById,
                ActionedAt = l.ActionedAt,
                RejectionReason = l.RejectionReason,
                CreatedAt = l.CreatedAt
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

        private async Task<EmployeeLeaveDto> GetSingleDtoAsync(int id, CancellationToken ct)
        {
            var paged = await ProjectAndPageAsync(BaseLeaveQuery().Where(l => l.Id == id), 1, 1, ct);
            return paged.Items[0];
        }

        private int RequireUserId()
        {
            if (int.TryParse(_currentUser.UserId, out var id) && id > 0)
                return id;
            throw new UnauthorizedException("User identity is required.");
        }
    }

    public class LeaveForwardService : ILeaveForwardService
    {
        private readonly HRPayrollDbContext _db;

        public LeaveForwardService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<PagedResult<LeaveForwardDto>> GetPagedAsync(
            int? year,
            int? employeeId,
            PagedQuery query,
            CancellationToken ct = default)
        {
            var q = _db.LeaveForwards
                .AsNoTracking()
                .Include(lf => lf.Employee)
                .Include(lf => lf.LeaveType)
                .AsQueryable();

            if (year.HasValue)
                q = q.Where(lf => lf.ToYear.Year == year.Value || lf.FromYear.Year == year.Value);
            if (employeeId.HasValue)
                q = q.Where(lf => lf.EmployeeId == employeeId.Value);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(lf =>
                    lf.Employee.EmployeeCode.ToLower().Contains(s)
                    || (lf.Employee.FirstName + " " + lf.Employee.LastName).ToLower().Contains(s));
            }

            q = q.OrderByDescending(lf => lf.ToYear).ThenBy(lf => lf.Employee.FirstName);

            return await q.Select(lf => new LeaveForwardDto
            {
                Id = lf.Id,
                EmployeeId = lf.EmployeeId,
                EmployeeCode = lf.Employee.EmployeeCode,
                EmployeeName = lf.Employee.FirstName + " " + lf.Employee.LastName,
                LeaveTypeId = lf.LeaveTypeId,
                LeaveTypeName = lf.LeaveType.Name,
                FromYear = lf.FromYear.Year,
                ToYear = lf.ToYear.Year,
                CarriedDays = lf.CarriedDays
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<CarryForwardResultDto> RunCarryForwardAsync(CarryForwardRequestDto dto, CancellationToken ct = default)
        {
            if (dto.FromYear < 2000 || dto.FromYear > 2100)
                throw new ValidationException("Invalid year specified.");

            int fromYear = dto.FromYear;
            int toYear = fromYear + 1;
            var fromDate = new DateTime(fromYear, 1, 1);
            var toDate = new DateTime(toYear, 1, 1);

            var cfTypes = await _db.LeaveTypes
                .AsNoTracking()
                .Where(lt => lt.IsCarryForwardable && lt.MaxCarryForwardDays > 0)
                .ToListAsync(ct);

            if (cfTypes.Count == 0)
            {
                return new CarryForwardResultDto
                {
                    FromYear = fromYear,
                    ToYear = toYear
                };
            }

            var activeEmployees = await _db.Employees
                .AsNoTracking()
                .Where(e => e.IsActive)
                .Select(e => new { e.Id, e.GradeId })
                .ToListAsync(ct);

            var existingSet = (await _db.LeaveForwards
                .AsNoTracking()
                .Where(lf => lf.FromYear.Year == fromYear && lf.ToYear.Year == toYear)
                .Select(lf => new { lf.EmployeeId, lf.LeaveTypeId })
                .ToListAsync(ct))
                .Select(x => (x.EmployeeId, x.LeaveTypeId))
                .ToHashSet();

            var gradeQuotas = (await _db.GradeLeaves.AsNoTracking().ToListAsync(ct))
                .ToDictionary(g => (g.GradeId, g.LeaveTypeId), g => g.AnnualQuota);

            var priorCarried = (await _db.LeaveForwards
                .AsNoTracking()
                .Where(lf => lf.ToYear.Year == fromYear)
                .GroupBy(lf => new { lf.EmployeeId, lf.LeaveTypeId })
                .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Days = g.Sum(x => x.CarriedDays) })
                .ToListAsync(ct))
                .ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Days);

            var usedDays = (await _db.EmployeeLeaves
                .AsNoTracking()
                .Where(l => l.StartDate.Year == fromYear && l.Status == LeaveStatus.Approved)
                .GroupBy(l => new { l.EmployeeId, l.LeaveTypeId })
                .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Days = g.Sum(x => x.TotalDays) })
                .ToListAsync(ct))
                .ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Days);

            var encashedDays = (await _db.LeaveEncashes
                .AsNoTracking()
                .Where(le => le.EncashDate.Year == fromYear)
                .GroupBy(le => new { le.EmployeeId, le.LeaveTypeId })
                .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Days = g.Sum(x => x.Days) })
                .ToListAsync(ct))
                .ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Days);

            var toInsert = new List<LeaveForward>();
            var touchedEmployees = new HashSet<int>();

            foreach (var emp in activeEmployees)
            {
                foreach (var lt in cfTypes)
                {
                    var key = (emp.Id, lt.Id);
                    if (existingSet.Contains(key)) continue;

                    decimal quota = gradeQuotas.GetValueOrDefault((emp.GradeId, lt.Id), 0m);
                    decimal prevCf = priorCarried.GetValueOrDefault(key, 0m);
                    decimal used = usedDays.GetValueOrDefault(key, 0m);
                    decimal enc = encashedDays.GetValueOrDefault(key, 0m);

                    decimal remaining = Math.Max(0m, quota + prevCf - used - enc);
                    decimal carried = Math.Min(remaining, lt.MaxCarryForwardDays);
                    if (carried <= 0m) continue;

                    toInsert.Add(new LeaveForward
                    {
                        EmployeeId = emp.Id,
                        LeaveTypeId = lt.Id,
                        FromYear = fromDate,
                        ToYear = toDate,
                        CarriedDays = carried
                    });
                    touchedEmployees.Add(emp.Id);
                }
            }

            if (toInsert.Count > 0)
                await _db.LeaveForwards.AddRangeAsync(toInsert, ct);

            await _db.SaveChangesAsync(ct);

            return new CarryForwardResultDto
            {
                FromYear = fromYear,
                ToYear = toYear,
                EmployeesProcessed = touchedEmployees.Count,
                RecordsCreated = toInsert.Count
            };
        }
    }

    public class LeaveEncashService : ILeaveEncashService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ILeaveService _leaveService;
        private readonly ISettingsService _settings;

        public LeaveEncashService(HRPayrollDbContext db, ILeaveService leaveService, ISettingsService settings)
        {
            _db = db;
            _leaveService = leaveService;
            _settings = settings;
        }

        public async Task<PagedResult<LeaveEncashDto>> GetPagedAsync(
            int? employeeId,
            PagedQuery query,
            CancellationToken ct = default)
        {
            var q = _db.LeaveEncashes
                .AsNoTracking()
                .Include(le => le.Employee)
                .Include(le => le.LeaveType)
                .AsQueryable();

            if (employeeId.HasValue)
                q = q.Where(le => le.EmployeeId == employeeId.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(le =>
                    le.Employee.EmployeeCode.ToLower().Contains(s)
                    || (le.Employee.FirstName + " " + le.Employee.LastName).ToLower().Contains(s));
            }

            q = q.OrderByDescending(le => le.EncashDate).ThenByDescending(le => le.Id);

            return await q.Select(le => new LeaveEncashDto
            {
                Id = le.Id,
                EmployeeId = le.EmployeeId,
                EmployeeCode = le.Employee.EmployeeCode,
                EmployeeName = le.Employee.FirstName + " " + le.Employee.LastName,
                LeaveTypeId = le.LeaveTypeId,
                LeaveTypeName = le.LeaveType.Name,
                Days = le.Days,
                Amount = le.Amount,
                EncashDate = le.EncashDate,
                IsPaid = le.IsPaid,
                PayrollRunId = le.PayrollRunId
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<LeaveEncashDto> CreateAsync(CreateLeaveEncashDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == dto.EmployeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), dto.EmployeeId);
            var lt = await _db.LeaveTypes.AsNoTracking().FirstOrDefaultAsync(l => l.Id == dto.LeaveTypeId, ct)
                ?? throw new NotFoundException(nameof(LeaveType), dto.LeaveTypeId);

            var encashDate = dto.EncashDate?.Date ?? DateTime.UtcNow.Date;
            var balanceResp = await _leaveService.GetBalanceAsync(emp.Id, encashDate.Year, ct);
            var bal = balanceResp.Balances.FirstOrDefault(b => b.LeaveTypeId == lt.Id);
            decimal available = bal?.Remaining ?? 0m;

            if (available < dto.Days)
                throw new InsufficientLeaveBalanceException(lt.Name, dto.Days, available);

            decimal daysBasis = await _settings.GetDecimalAsync("Payroll.DaysBasis", 30m, ct);
            if (daysBasis <= 0m) daysBasis = 30m;

            decimal dailyRate = emp.BasicSalary / daysBasis;
            decimal amount = Math.Round(dailyRate * dto.Days, 2, MidpointRounding.AwayFromZero);

            var entity = new LeaveEncash
            {
                EmployeeId = emp.Id,
                LeaveTypeId = lt.Id,
                Days = dto.Days,
                Amount = amount,
                EncashDate = encashDate,
                IsPaid = false
            };

            await _db.LeaveEncashes.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new LeaveEncashDto
            {
                Id = entity.Id,
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                LeaveTypeId = lt.Id,
                LeaveTypeName = lt.Name,
                Days = entity.Days,
                Amount = entity.Amount,
                EncashDate = entity.EncashDate,
                IsPaid = entity.IsPaid,
                PayrollRunId = entity.PayrollRunId
            };
        }
    }
}
