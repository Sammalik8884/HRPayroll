using System.Globalization;
using Application.Common;
using Application.DTOs.System;
using Application.Exceptions;
using Application.Interfaces;
using Application.Security;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.SystemFeatures
{
    public class AuditLogService : IAuditLogService
    {
        private readonly HRPayrollDbContext _db;

        public AuditLogService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<PagedResult<AuditLogDto>> GetPagedAsync(AuditLogQuery query, CancellationToken ct = default)
        {
            var q = _db.AuditLogs.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(query.EntityName))
            {
                var e = query.EntityName.Trim();
                q = q.Where(a => a.EntityName == e);
            }

            if (!string.IsNullOrWhiteSpace(query.Action))
            {
                var act = query.Action.Trim();
                q = q.Where(a => a.Action == act);
            }

            if (!string.IsNullOrWhiteSpace(query.ChangedBy))
            {
                var cb = query.ChangedBy.Trim().ToLower();
                q = q.Where(a => a.ChangedBy.ToLower().Contains(cb));
            }

            if (!string.IsNullOrWhiteSpace(query.EntityId))
            {
                var eid = query.EntityId.Trim();
                q = q.Where(a => a.EntityId == eid);
            }

            if (query.FromDate.HasValue)
            {
                var from = query.FromDate.Value.Date;
                q = q.Where(a => a.ChangedAt >= from);
            }

            if (query.ToDate.HasValue)
            {
                var toExclusive = query.ToDate.Value.Date.AddDays(1);
                q = q.Where(a => a.ChangedAt < toExclusive);
            }

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(a =>
                    a.EntityName.ToLower().Contains(s)
                    || a.ChangedBy.ToLower().Contains(s)
                    || a.EntityId.ToLower().Contains(s));
            }

            q = q.OrderByDescending(a => a.ChangedAt).ThenByDescending(a => a.Id);

            return await q.Select(a => new AuditLogDto
            {
                Id = a.Id,
                EntityName = a.EntityName,
                EntityId = a.EntityId,
                Action = a.Action,
                ChangedBy = a.ChangedBy,
                ChangedAt = a.ChangedAt,
                OldValues = a.OldValues,
                NewValues = a.NewValues
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<List<string>> GetEntityNamesAsync(CancellationToken ct = default)
        {
            return await _db.AuditLogs
                .AsNoTracking()
                .Select(a => a.EntityName)
                .Distinct()
                .OrderBy(n => n)
                .ToListAsync(ct);
        }
    }

    public class NotificationCenterService : INotificationCenterService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ICurrentUserService _currentUser;

        public NotificationCenterService(HRPayrollDbContext db, ICurrentUserService currentUser)
        {
            _db = db;
            _currentUser = currentUser;
        }

        public async Task<PagedResult<NotificationDto>> GetMyPagedAsync(
            bool unreadOnly,
            PagedQuery query,
            CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var q = _db.Notifications
                .AsNoTracking()
                .Where(n => n.UserId == userId);

            if (unreadOnly)
                q = q.Where(n => !n.IsRead);

            q = q.OrderByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id);

            return await q.Select(n => new NotificationDto
            {
                Id = n.Id,
                Title = n.Title,
                Message = n.Message,
                Type = n.Type,
                Link = n.Link,
                IsRead = n.IsRead,
                ReadAt = n.ReadAt,
                CreatedAt = n.CreatedAt
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<int> GetUnreadCountAsync(CancellationToken ct = default)
        {
            var userId = RequireUserId();
            return await _db.Notifications
                .AsNoTracking()
                .CountAsync(n => n.UserId == userId && !n.IsRead, ct);
        }

        public async Task MarkReadAsync(int id, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var notification = await _db.Notifications
                .FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId, ct)
                ?? throw new NotFoundException(nameof(Notification), id);

            if (!notification.IsRead)
            {
                notification.IsRead = true;
                notification.ReadAt = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
            }
        }

        public async Task MarkAllReadAsync(CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var now = DateTime.UtcNow;
            await _db.Notifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(n => n.IsRead, true)
                    .SetProperty(n => n.ReadAt, now), ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var notification = await _db.Notifications
                .FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId, ct)
                ?? throw new NotFoundException(nameof(Notification), id);

            _db.Notifications.Remove(notification);
            await _db.SaveChangesAsync(ct);
        }

        private int RequireUserId()
        {
            if (int.TryParse(_currentUser.UserId, out var id) && id > 0)
                return id;
            throw new UnauthorizedException("User identity is required.");
        }
    }

    public class DashboardSummaryRow
    {
        public int ActiveEmployees { get; set; }
        public int PresentToday { get; set; }
        public int LateToday { get; set; }
        public int OnLeaveToday { get; set; }
        public int PendingLeaves { get; set; }
        public int PendingAdvances { get; set; }
        public decimal LoansOutstanding { get; set; }
        public int NewHiresThisMonth { get; set; }
        public decimal? LastPayrollNet { get; set; }
        public int? LastPayrollYear { get; set; }
        public int? LastPayrollMonth { get; set; }
    }

    public class DashboardService : IDashboardService
    {
        private readonly HRPayrollDbContext _db;

        public DashboardService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<DashboardSummaryDto> GetSummaryAsync(CancellationToken ct = default)
        {
            var today = DateTime.UtcNow.Date;
            var tomorrow = today.AddDays(1);
            var monthStart = new DateTime(today.Year, today.Month, 1);

            var row = await _db.Database
                .SqlQuery<DashboardSummaryRow>($@"
                    SELECT
                        (SELECT COUNT(*) FROM Employees WHERE IsDeleted = 0 AND IsActive = 1) AS ActiveEmployees,
                        (SELECT COUNT(*) FROM Attendances a JOIN Employees e ON e.Id = a.EmployeeId WHERE e.IsDeleted = 0 AND e.IsActive = 1 AND a.AttendanceDate >= {today} AND a.AttendanceDate < {tomorrow} AND a.Status IN ('Present', 'Late', 'HalfDay')) AS PresentToday,
                        (SELECT COUNT(*) FROM Attendances a JOIN Employees e ON e.Id = a.EmployeeId WHERE e.IsDeleted = 0 AND e.IsActive = 1 AND a.AttendanceDate >= {today} AND a.AttendanceDate < {tomorrow} AND a.Status = 'Late') AS LateToday,
                        (SELECT COUNT(*) FROM EmployeeLeaves WHERE IsDeleted = 0 AND Status = 'Approved' AND StartDate < {tomorrow} AND EndDate >= {today}) AS OnLeaveToday,
                        (SELECT COUNT(*) FROM EmployeeLeaves WHERE IsDeleted = 0 AND Status = 'Pending') AS PendingLeaves,
                        (SELECT COUNT(*) FROM Advances WHERE IsDeleted = 0 AND Status = 'Pending') AS PendingAdvances,
                        (SELECT ISNULL(SUM(RemainingBalance), 0) FROM Loans WHERE IsDeleted = 0 AND Status = 'Active') AS LoansOutstanding,
                        (SELECT COUNT(*) FROM Employees WHERE IsDeleted = 0 AND IsActive = 1 AND JoiningDate >= {monthStart}) AS NewHiresThisMonth,
                        (SELECT TOP 1 TotalNet FROM PayRollRuns WHERE IsDeleted = 0 AND Status = 'Final' ORDER BY Year DESC, Month DESC) AS LastPayrollNet,
                        (SELECT TOP 1 Year FROM PayRollRuns WHERE IsDeleted = 0 AND Status = 'Final' ORDER BY Year DESC, Month DESC) AS LastPayrollYear,
                        (SELECT TOP 1 Month FROM PayRollRuns WHERE IsDeleted = 0 AND Status = 'Final' ORDER BY Year DESC, Month DESC) AS LastPayrollMonth")
                .FirstAsync(ct);

            return new DashboardSummaryDto
            {
                ActiveEmployees = row.ActiveEmployees,
                PresentToday = row.PresentToday,
                LateToday = row.LateToday,
                OnLeaveToday = row.OnLeaveToday,
                PendingLeaves = row.PendingLeaves,
                PendingAdvances = row.PendingAdvances,
                LoansOutstanding = row.LoansOutstanding,
                NewHiresThisMonth = row.NewHiresThisMonth,
                LastPayrollNet = row.LastPayrollNet,
                LastPayrollYear = row.LastPayrollYear,
                LastPayrollMonth = row.LastPayrollMonth
            };
        }

        public async Task<DashboardTrendsDto> GetTrendsAsync(CancellationToken ct = default)
        {
            var runs = await _db.PayrollRuns
                .AsNoTracking()
                .Where(r => r.Status == PayrollRunStatus.Final)
                .OrderByDescending(r => r.Year)
                .ThenByDescending(r => r.Month)
                .Take(6)
                .ToListAsync(ct);

            runs.Reverse();

            var payrollPoints = runs.Select(r => new PayrollTrendPointDto
            {
                Year = r.Year,
                Month = r.Month,
                Label = new DateTime(r.Year, r.Month, 1).ToString("MMM yy", CultureInfo.InvariantCulture),
                TotalGross = r.TotalGross,
                TotalNet = r.TotalNet,
                EmployeeCount = r.EmployeeCount
            }).ToList();

            var headcount = await _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Where(e => e.IsActive)
                .GroupBy(e => e.Department.Name)
                .Select(g => new DepartmentHeadcountDto
                {
                    DepartmentName = g.Key,
                    Count = g.Count()
                })
                .OrderByDescending(x => x.Count)
                .ToListAsync(ct);

            var today = DateTime.UtcNow.Date;
            var start7 = today.AddDays(-6);
            var end7 = today.AddDays(1);

            var rawAtt = await _db.Attendances
                .AsNoTracking()
                .Where(a => a.AttendanceDate >= start7 && a.AttendanceDate < end7)
                .GroupBy(a => new { a.AttendanceDate.Date, a.Status })
                .Select(g => new { Date = g.Key.Date, g.Key.Status, Count = g.Count() })
                .ToListAsync(ct);

            var attTrend = new List<DailyAttendanceTrendDto>(7);
            for (var d = start7; d <= today; d = d.AddDays(1))
            {
                var dayRows = rawAtt.Where(x => x.Date == d).ToList();
                int present = dayRows
                    .Where(x => x.Status is AttendanceStatus.Present or AttendanceStatus.Late or AttendanceStatus.HalfDay)
                    .Sum(x => x.Count);
                int absent = dayRows.Where(x => x.Status == AttendanceStatus.Absent).Sum(x => x.Count);
                int leave = dayRows.Where(x => x.Status == AttendanceStatus.Leave).Sum(x => x.Count);

                attTrend.Add(new DailyAttendanceTrendDto
                {
                    Date = d,
                    Label = d.ToString("dd MMM", CultureInfo.InvariantCulture),
                    Present = present,
                    Absent = absent,
                    Leave = leave
                });
            }

            return new DashboardTrendsDto
            {
                PayrollRuns = payrollPoints,
                DepartmentHeadcount = headcount,
                AttendanceLast7Days = attTrend
            };
        }
    }

    public class SearchService : ISearchService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ICurrentUserService _currentUser;
        private readonly IPermissionService _permissions;

        public SearchService(
            HRPayrollDbContext db,
            ICurrentUserService currentUser,
            IPermissionService permissions)
        {
            _db = db;
            _currentUser = currentUser;
            _permissions = permissions;
        }

        public async Task<List<SearchResultDto>> SearchAsync(string query, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(query) || query.Trim().Length < 2)
                return new List<SearchResultDto>();

            var term = query.Trim();
            var termLower = term.ToLowerInvariant();
            var results = new List<SearchResultDto>();

            int.TryParse(_currentUser.UserId, out var userId);

            if (userId > 0 && await _permissions.HasPermissionAsync(userId, Permissions.EmployeesView, ct))
            {
                var cnicNorm = term.Replace("-", string.Empty);
                var emps = await _db.Employees
                    .AsNoTracking()
                    .Include(e => e.Department)
                    .Where(e =>
                        e.EmployeeCode.ToLower().Contains(termLower)
                        || (e.FirstName + " " + e.LastName).ToLower().Contains(termLower)
                        || e.CNIC.Contains(cnicNorm))
                    .OrderBy(e => e.FirstName)
                    .Take(5)
                    .ToListAsync(ct);

                foreach (var e in emps)
                {
                    results.Add(new SearchResultDto(
                        "Employee",
                        e.Id,
                        $"{e.FirstName} {e.LastName}".Trim(),
                        $"{e.EmployeeCode} · {e.Department?.Name}",
                        $"/employees/{e.Id}"));
                }
            }

            var depts = await _db.Departments
                .AsNoTracking()
                .Where(d => d.Name.ToLower().Contains(termLower))
                .OrderBy(d => d.Name)
                .Take(5)
                .ToListAsync(ct);

            foreach (var d in depts)
            {
                results.Add(new SearchResultDto(
                    "Department",
                    d.Id,
                    d.Name,
                    "Organization Department",
                    "/departments"));
            }

            if (userId > 0 && await _permissions.HasPermissionAsync(userId, Permissions.PayrollView, ct))
            {
                var allRuns = await _db.PayrollRuns
                    .AsNoTracking()
                    .OrderByDescending(r => r.Year)
                    .ThenByDescending(r => r.Month)
                    .Take(48)
                    .ToListAsync(ct);

                var matchedRuns = allRuns
                    .Where(r =>
                    {
                        var ym = $"{r.Year}-{r.Month:00}";
                        var mName = new DateTime(r.Year, r.Month, 1).ToString("MMMM yyyy", CultureInfo.InvariantCulture);
                        return r.Year.ToString(CultureInfo.InvariantCulture).Contains(term)
                            || ym.Contains(term, StringComparison.OrdinalIgnoreCase)
                            || mName.Contains(term, StringComparison.OrdinalIgnoreCase);
                    })
                    .Take(5);

                foreach (var r in matchedRuns)
                {
                    var label = new DateTime(r.Year, r.Month, 1).ToString("MMMM yyyy", CultureInfo.InvariantCulture);
                    results.Add(new SearchResultDto(
                        "Payroll Run",
                        r.Id,
                        $"Payroll · {label}",
                        $"{r.Status} · {r.EmployeeCount} employees · Net {r.TotalNet:N0}",
                        $"/payroll/runs/{r.Id}"));
                }
            }

            return results;
        }
    }
}
