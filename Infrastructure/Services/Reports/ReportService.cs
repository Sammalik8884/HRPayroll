using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using Application.Exceptions;
using Application.Interfaces;
using Application.Payroll;
using Application.Reports;
using Application.Security;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Infrastructure.Services.Payroll;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;

namespace Infrastructure.Services.Reports
{
    public class DeptSalaryRow
    {
        public string? DepartmentName { get; set; }
        public int IsGrandTotal { get; set; }
        public int EmployeeCount { get; set; }
        public decimal TotalGross { get; set; }
        public decimal TotalDeductions { get; set; }
        public decimal TotalNet { get; set; }
    }

    public class ReportService : IReportService
    {
        private const int MaxReportRows = 10_000;

        private static readonly IReadOnlyList<ReportDefinition> Definitions = new[]
        {
            new ReportDefinition("attendance-daily", "Daily Attendance Sheet", "Attendance", Permissions.AttendanceView, new[] { "date", "departmentId" }),
            new ReportDefinition("attendance-monthly-summary", "Monthly Attendance Summary", "Attendance", Permissions.AttendanceView, new[] { "year", "month", "departmentId" }),
            new ReportDefinition("attendance-register", "Monthly Attendance Register (Grid)", "Attendance", Permissions.AttendanceView, new[] { "year", "month", "departmentId" }),
            new ReportDefinition("overtime", "Overtime Report", "Attendance", Permissions.AttendanceView, new[] { "year", "month", "departmentId" }),
            new ReportDefinition("salary-summary", "Monthly Salary Summary", "Payroll", Permissions.PayrollView, new[] { "runId" }),
            new ReportDefinition("salary-department", "Department-Wise Salary Summary", "Payroll", Permissions.PayrollView, new[] { "runId" }),
            new ReportDefinition("bank-transfer", "Bank Transfer Advice List", "Payroll", Permissions.PayrollView, new[] { "runId" }),
            new ReportDefinition("eobi", "EOBI Contribution Schedule", "Statutory & Funds", Permissions.PayrollView, new[] { "runId" }),
            new ReportDefinition("sessi", "SESSI Contribution Schedule", "Statutory & Funds", Permissions.PayrollView, new[] { "runId" }),
            new ReportDefinition("funds", "Provident / Welfare Funds Report", "Statutory & Funds", Permissions.PayrollView, new[] { "runId" }),
            new ReportDefinition("loans", "Employee Loans Summary", "Loans & Advances", Permissions.LoansView, new[] { "status" }),
            new ReportDefinition("advances", "Salary Advances Report", "Loans & Advances", Permissions.AdvancesManage, new[] { "year", "status" }),
            new ReportDefinition("leave-balance", "Employee Leave Balance Summary", "Leave", Permissions.LeaveView, new[] { "year", "departmentId" })
        };

        private readonly HRPayrollDbContext _db;
        private readonly IPermissionService _permissions;
        private readonly ICurrentUserService _currentUser;
        private readonly IMemoryCache _cache;
        private readonly ILogger<ReportService> _logger;

        public ReportService(
            HRPayrollDbContext db,
            IPermissionService permissions,
            ICurrentUserService currentUser,
            IMemoryCache cache,
            ILogger<ReportService> logger)
        {
            _db = db;
            _permissions = permissions;
            _currentUser = currentUser;
            _cache = cache;
            _logger = logger;
        }

        public IReadOnlyList<ReportDefinition> Catalog => Definitions;

        public async Task<IReadOnlyList<ReportDefinition>> GetAccessibleCatalogAsync(CancellationToken ct = default)
        {
            var userId = RequireUserId();
            var list = new List<ReportDefinition>();
            foreach (var def in Definitions)
            {
                if (await _permissions.HasPermissionAsync(userId, def.RequiredPermission, ct))
                    list.Add(def);
            }
            return list;
        }

        public async Task<ReportPreviewDto> PreviewAsync(string key, ReportParameters parameters, CancellationToken ct = default)
        {
            var table = await BuildAsync(key, parameters, ct);
            int totalRows = table.Rows.Count;
            int totalPages = Math.Max(1, (int)Math.Ceiling(totalRows / (double)parameters.PageSize));
            int page = Math.Min(parameters.Page, totalPages);

            var slice = table.Rows
                .Skip((page - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToList();

            return new ReportPreviewDto
            {
                Key = table.Key,
                Title = table.Title,
                Subtitle = table.Subtitle,
                Columns = table.Columns,
                Rows = slice,
                Totals = table.Totals,
                TotalRows = totalRows,
                Page = page,
                PageSize = parameters.PageSize,
                TotalPages = totalPages
            };
        }

        public async Task<ReportTable> BuildAsync(string key, ReportParameters parameters, CancellationToken ct = default)
        {
            var def = Definitions.FirstOrDefault(d => string.Equals(d.Key, key, StringComparison.OrdinalIgnoreCase))
                ?? throw new NotFoundException($"Report '{key}' was not found.");

            var userId = RequireUserId();
            if (!await _permissions.HasPermissionAsync(userId, def.RequiredPermission, ct))
                throw new UnauthorizedException($"Missing permission '{def.RequiredPermission}' for report '{def.Title}'.");

            var sw = Stopwatch.StartNew();

            ReportTable table;
            if (def.Key == "attendance-daily")
            {
                table = await BuildDailyAttendanceAsync(parameters, ct);
            }
            else
            {
                var cacheKey = BuildCacheKey(def.Key, parameters);
                if (!_cache.TryGetValue(cacheKey, out ReportTable? cached) || cached is null)
                {
                    cached = await BuildByKeyAsync(def.Key, parameters, ct);
                    _cache.Set(cacheKey, cached, TimeSpan.FromMinutes(5));
                }
                table = cached;
            }

            sw.Stop();
            _logger.LogInformation(
                "Report {ReportKey} built for {Params} by {UserId} in {DurationMs}ms with {RowCount} rows",
                def.Key,
                JsonSerializer.Serialize(new { parameters.Date, parameters.Year, parameters.Month, parameters.RunId, parameters.DepartmentId, parameters.Status }),
                userId,
                sw.ElapsedMilliseconds,
                table.Rows.Count);

            return table;
        }

        private Task<ReportTable> BuildByKeyAsync(string key, ReportParameters p, CancellationToken ct) => key switch
        {
            "attendance-monthly-summary" => BuildAttendanceMonthlySummaryAsync(p, ct),
            "attendance-register" => BuildAttendanceRegisterAsync(p, ct),
            "overtime" => BuildOvertimeAsync(p, ct),
            "salary-summary" => BuildSalarySummaryAsync(p, ct),
            "salary-department" => BuildSalaryDepartmentAsync(p, ct),
            "bank-transfer" => BuildBankTransferAsync(p, ct),
            "eobi" => BuildEobiAsync(p, ct),
            "sessi" => BuildSessiAsync(p, ct),
            "funds" => BuildFundsAsync(p, ct),
            "loans" => BuildLoansAsync(p, ct),
            "advances" => BuildAdvancesAsync(p, ct),
            "leave-balance" => BuildLeaveBalanceAsync(p, ct),
            _ => throw new NotFoundException($"Report '{key}' was not found.")
        };

        private async Task<ReportTable> BuildDailyAttendanceAsync(ReportParameters p, CancellationToken ct)
        {
            var date = (p.Date ?? DateTime.UtcNow).Date;
            var emps = await _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Include(e => e.Shift)
                .Where(e => e.IsActive && (!p.DepartmentId.HasValue || e.DepartmentId == p.DepartmentId.Value))
                .OrderBy(e => e.EmployeeCode)
                .Take(MaxReportRows + 1)
                .ToListAsync(ct);

            EnsureUnderRowCap(emps.Count);

            var empIds = emps.Select(e => e.Id).ToList();
            var atts = await _db.Attendances
                .AsNoTracking()
                .Include(a => a.Shift)
                .Where(a => a.AttendanceDate == date && empIds.Contains(a.EmployeeId))
                .ToDictionaryAsync(a => a.EmployeeId, ct);

            var rows = emps.Select(e =>
            {
                atts.TryGetValue(e.Id, out var a);
                return new object?[]
                {
                    e.EmployeeCode,
                    $"{e.FirstName} {e.LastName}".Trim(),
                    e.Department?.Name ?? string.Empty,
                    a?.Shift?.Name ?? e.Shift?.Name ?? "—",
                    a?.Status.ToString() ?? "Unmarked",
                    a?.TimeIn?.ToString("HH:mm") ?? "—",
                    a?.TimeOut?.ToString("HH:mm") ?? "—",
                    a?.WorkHours ?? 0m,
                    a?.LateMinutes ?? 0
                };
            }).ToList();

            return new ReportTable
            {
                Key = "attendance-daily",
                Title = "Daily Attendance Sheet",
                Subtitle = date.ToString("dd MMM yyyy", CultureInfo.InvariantCulture),
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("dept", "Department", ReportColumnKind.Text),
                    new("shift", "Shift", ReportColumnKind.Text),
                    new("status", "Status", ReportColumnKind.Text),
                    new("in", "Time In", ReportColumnKind.Text),
                    new("out", "Time Out", ReportColumnKind.Text),
                    new("work", "Work Hrs", ReportColumnKind.Number),
                    new("late", "Late Min", ReportColumnKind.Number)
                },
                Rows = rows
            };
        }

        private async Task<ReportTable> BuildAttendanceMonthlySummaryAsync(ReportParameters p, CancellationToken ct)
        {
            var (year, month, start, end) = RequireYearMonth(p);
            var emps = await _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Where(e => e.IsActive && (!p.DepartmentId.HasValue || e.DepartmentId == p.DepartmentId.Value))
                .OrderBy(e => e.EmployeeCode)
                .Take(MaxReportRows + 1)
                .ToListAsync(ct);

            EnsureUnderRowCap(emps.Count);
            var empIds = emps.Select(e => e.Id).ToList();

            var atts = await _db.Attendances
                .AsNoTracking()
                .Where(a => a.AttendanceDate >= start && a.AttendanceDate <= end && empIds.Contains(a.EmployeeId))
                .GroupBy(a => new { a.EmployeeId, a.Status })
                .Select(g => new
                {
                    g.Key.EmployeeId,
                    g.Key.Status,
                    Count = g.Count(),
                    WorkHours = g.Sum(x => x.WorkHours ?? 0m),
                    OTHours = g.Sum(x => x.OTHours ?? 0m),
                    LateMin = g.Sum(x => x.LateMinutes)
                })
                .ToListAsync(ct);

            var byEmp = atts.GroupBy(x => x.EmployeeId).ToDictionary(g => g.Key, g => g.ToList());

            int tp = 0, tl = 0, thd = 0, ta = 0, tlv = 0, thol = 0, two = 0, tlm = 0;
            decimal twh = 0m, tot = 0m;
            var rows = new List<object?[]>(emps.Count);

            foreach (var e in emps)
            {
                byEmp.TryGetValue(e.Id, out var g);
                g ??= new();

                int pr = g.Where(x => x.Status == AttendanceStatus.Present).Sum(x => x.Count);
                int la = g.Where(x => x.Status == AttendanceStatus.Late).Sum(x => x.Count);
                int hd = g.Where(x => x.Status == AttendanceStatus.HalfDay).Sum(x => x.Count);
                int ab = g.Where(x => x.Status == AttendanceStatus.Absent).Sum(x => x.Count);
                int lv = g.Where(x => x.Status == AttendanceStatus.Leave).Sum(x => x.Count);
                int hl = g.Where(x => x.Status == AttendanceStatus.Holiday).Sum(x => x.Count);
                int wo = g.Where(x => x.Status == AttendanceStatus.WeekOff).Sum(x => x.Count);
                decimal wh = g.Sum(x => x.WorkHours);
                decimal ot = g.Sum(x => x.OTHours);
                int lm = g.Sum(x => x.LateMin);

                tp += pr; tl += la; thd += hd; ta += ab; tlv += lv; thol += hl; two += wo; tlm += lm;
                twh += wh; tot += ot;

                rows.Add(new object?[]
                {
                    e.EmployeeCode, $"{e.FirstName} {e.LastName}".Trim(), e.Department?.Name ?? string.Empty,
                    pr, la, hd, ab, lv, hl, wo, wh, ot, lm
                });
            }

            return new ReportTable
            {
                Key = "attendance-monthly-summary",
                Title = "Monthly Attendance Summary",
                Subtitle = start.ToString("MMMM yyyy", CultureInfo.InvariantCulture),
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("dept", "Department", ReportColumnKind.Text),
                    new("p", "Present", ReportColumnKind.Number),
                    new("l", "Late", ReportColumnKind.Number),
                    new("hd", "HalfDay", ReportColumnKind.Number),
                    new("a", "Absent", ReportColumnKind.Number),
                    new("lv", "Leave", ReportColumnKind.Number),
                    new("h", "Holiday", ReportColumnKind.Number),
                    new("wo", "WeekOff", ReportColumnKind.Number),
                    new("wh", "Work Hrs", ReportColumnKind.Number),
                    new("ot", "OT Hrs", ReportColumnKind.Number),
                    new("lm", "Late Min", ReportColumnKind.Number)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} employees", null, tp, tl, thd, ta, tlv, thol, two, twh, tot, tlm }
            };
        }

        private async Task<ReportTable> BuildAttendanceRegisterAsync(ReportParameters p, CancellationToken ct)
        {
            var (year, month, start, end) = RequireYearMonth(p);
            var emps = await _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Where(e => e.IsActive && (!p.DepartmentId.HasValue || e.DepartmentId == p.DepartmentId.Value))
                .OrderBy(e => e.EmployeeCode)
                .Take(MaxReportRows + 1)
                .Select(e => new { e.Id, e.EmployeeCode, Name = e.FirstName + " " + e.LastName, Dept = e.Department != null ? e.Department.Name : string.Empty })
                .ToListAsync(ct);

            EnsureUnderRowCap(emps.Count);
            var empIds = emps.Select(e => e.Id).ToList();

            var atts = await _db.Attendances
                .AsNoTracking()
                .Where(a => a.AttendanceDate >= start && a.AttendanceDate <= end && empIds.Contains(a.EmployeeId))
                .Select(a => new { a.EmployeeId, a.AttendanceDate, a.Status })
                .ToListAsync(ct);

            return AttendanceRegisterBuilder.Build(
                year,
                month,
                emps.Select(e => (e.Id, e.EmployeeCode, e.Name, e.Dept)),
                atts.Select(a => (a.EmployeeId, a.AttendanceDate, a.Status)));
        }

        private async Task<ReportTable> BuildOvertimeAsync(ReportParameters p, CancellationToken ct)
        {
            var (year, month, start, end) = RequireYearMonth(p);
            var q = _db.Attendances
                .AsNoTracking()
                .Include(a => a.Employee).ThenInclude(e => e.Department)
                .Where(a => a.AttendanceDate >= start && a.AttendanceDate <= end && (a.OTHours ?? 0m) > 0m);

            if (p.DepartmentId.HasValue)
                q = q.Where(a => a.Employee.DepartmentId == p.DepartmentId.Value);

            var data = await q
                .GroupBy(a => new
                {
                    a.EmployeeId,
                    a.Employee.EmployeeCode,
                    Name = a.Employee.FirstName + " " + a.Employee.LastName,
                    Dept = a.Employee.Department != null ? a.Employee.Department.Name : string.Empty
                })
                .Select(g => new
                {
                    g.Key.EmployeeCode,
                    g.Key.Name,
                    g.Key.Dept,
                    OtDays = g.Count(),
                    OtHours = g.Sum(x => x.OTHours ?? 0m)
                })
                .OrderByDescending(x => x.OtHours)
                .Take(MaxReportRows + 1)
                .ToListAsync(ct);

            EnsureUnderRowCap(data.Count);

            var rows = data.Select(x => new object?[] { x.EmployeeCode, x.Name, x.Dept, x.OtDays, x.OtHours }).ToList();
            return new ReportTable
            {
                Key = "overtime",
                Title = "Overtime Report",
                Subtitle = start.ToString("MMMM yyyy", CultureInfo.InvariantCulture),
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("dept", "Department", ReportColumnKind.Text),
                    new("days", "OT Days", ReportColumnKind.Number),
                    new("hours", "Total OT Hours", ReportColumnKind.Number)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} employees", null, data.Sum(x => x.OtDays), data.Sum(x => x.OtHours) }
            };
        }

        private async Task<ReportTable> BuildSalarySummaryAsync(ReportParameters p, CancellationToken ct)
        {
            var run = await RequirePayrollRunAsync(p, ct);
            var details = await _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.Employee).ThenInclude(e => e.Department)
                .Where(d => d.PayrollRunId == run.Id)
                .OrderBy(d => d.Employee.EmployeeCode)
                .Take(MaxReportRows + 1)
                .ToListAsync(ct);

            EnsureUnderRowCap(details.Count);

            decimal tBasic = 0m, tAllow = 0m, tOt = 0m, tGross = 0m, tDed = 0m, tNet = 0m;
            var rows = new List<object?[]>(details.Count);

            foreach (var d in details)
            {
                decimal allDed = d.TotalDeductions + d.TotalFundsEmployee + d.EOBI + d.SESSI + d.LoanDeduction + d.AdvanceDeduction;
                tBasic += d.BasicSalary;
                tAllow += d.TotalAllowances;
                tOt += d.OvertimeAmount;
                tGross += d.GrossSalary;
                tDed += allDed;
                tNet += d.NetSalary;

                rows.Add(new object?[]
                {
                    d.Employee.EmployeeCode,
                    $"{d.Employee.FirstName} {d.Employee.LastName}".Trim(),
                    d.Employee.Department?.Name ?? string.Empty,
                    d.BasicSalary, d.TotalAllowances, d.OvertimeAmount, d.GrossSalary, allDed, d.NetSalary
                });
            }

            return new ReportTable
            {
                Key = "salary-summary",
                Title = "Monthly Salary Summary",
                Subtitle = $"{new DateTime(run.Year, run.Month, 1):MMMM yyyy} ({run.Status})",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("dept", "Department", ReportColumnKind.Text),
                    new("basic", "Basic", ReportColumnKind.Money),
                    new("allow", "Allowances", ReportColumnKind.Money),
                    new("ot", "Overtime", ReportColumnKind.Money),
                    new("gross", "Gross", ReportColumnKind.Money),
                    new("ded", "All Deductions", ReportColumnKind.Money),
                    new("net", "Net Pay", ReportColumnKind.Money)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} employees", null, tBasic, tAllow, tOt, tGross, tDed, tNet }
            };
        }

        private async Task<ReportTable> BuildSalaryDepartmentAsync(ReportParameters p, CancellationToken ct)
        {
            var run = await RequirePayrollRunAsync(p, ct);
            int runId = run.Id;

            var raw = await _db.Database
                .SqlQuery<DeptSalaryRow>($@"
                    SELECT d.Name AS DepartmentName,
                           CAST(GROUPING(d.Name) AS int) AS IsGrandTotal,
                           COUNT(*) AS EmployeeCount,
                           ISNULL(SUM(pd.GrossSalary), 0) AS TotalGross,
                           ISNULL(SUM(pd.TotalDeductions + pd.TotalFundsEmployee + pd.EOBI + pd.SESSI + pd.LoanDeduction + pd.AdvanceDeduction), 0) AS TotalDeductions,
                           ISNULL(SUM(pd.NetSalary), 0) AS TotalNet
                    FROM PayRollDetails pd
                    JOIN Employees e ON e.Id = pd.EmployeeId
                    JOIN Departments d ON d.Id = e.DepartmentId
                    WHERE pd.PayrollRunId = {runId}
                    GROUP BY GROUPING SETS ((d.Name), ())")
                .ToListAsync(ct);

            var deptRows = raw.Where(r => r.IsGrandTotal == 0).OrderBy(r => r.DepartmentName).ToList();
            var grand = raw.FirstOrDefault(r => r.IsGrandTotal == 1);

            var rows = deptRows
                .Select(r => new object?[] { r.DepartmentName ?? "—", r.EmployeeCount, r.TotalGross, r.TotalDeductions, r.TotalNet })
                .ToList();

            object?[]? totals = grand is null
                ? null
                : new object?[] { "GRAND TOTAL", grand.EmployeeCount, grand.TotalGross, grand.TotalDeductions, grand.TotalNet };

            return new ReportTable
            {
                Key = "salary-department",
                Title = "Department-Wise Salary Summary",
                Subtitle = $"{new DateTime(run.Year, run.Month, 1):MMMM yyyy} ({run.Status})",
                Columns = new()
                {
                    new("dept", "Department", ReportColumnKind.Text),
                    new("count", "Employees", ReportColumnKind.Number),
                    new("gross", "Total Gross", ReportColumnKind.Money),
                    new("ded", "Total Deductions", ReportColumnKind.Money),
                    new("net", "Total Net Pay", ReportColumnKind.Money)
                },
                Rows = rows,
                Totals = totals
            };
        }

        private async Task<ReportTable> BuildBankTransferAsync(ReportParameters p, CancellationToken ct)
        {
            var run = await RequirePayrollRunAsync(p, ct);
            var details = await _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.Employee)
                .Where(d => d.PayrollRunId == run.Id)
                .OrderBy(d => d.Employee.BankName)
                .ThenBy(d => d.Employee.BankBranchCode)
                .ThenBy(d => d.Employee.EmployeeCode)
                .Take(MaxReportRows + 1)
                .ToListAsync(ct);

            EnsureUnderRowCap(details.Count);

            var rows = details.Select(d => new object?[]
            {
                d.Employee.EmployeeCode,
                $"{d.Employee.FirstName} {d.Employee.LastName}".Trim(),
                d.Employee.BankName ?? "—",
                d.Employee.BankBranchCode ?? "—",
                d.Employee.BankAccountNumber ?? "—",
                d.Employee.IBAN ?? "—",
                d.NetSalary
            }).ToList();

            return new ReportTable
            {
                Key = "bank-transfer",
                Title = "Bank Transfer Advice List",
                Subtitle = $"{new DateTime(run.Year, run.Month, 1):MMMM yyyy} ({run.Status})",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("bank", "Bank", ReportColumnKind.Text),
                    new("branch", "Branch Code", ReportColumnKind.Text),
                    new("acct", "Account No", ReportColumnKind.Text),
                    new("iban", "IBAN", ReportColumnKind.Text),
                    new("net", "Net Transfer", ReportColumnKind.Money)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} employees", null, null, null, null, details.Sum(d => d.NetSalary) }
            };
        }

        private async Task<ReportTable> BuildEobiAsync(ReportParameters p, CancellationToken ct)
        {
            var run = await RequirePayrollRunAsync(p, ct);
            var details = await _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.Employee)
                .Where(d => d.PayrollRunId == run.Id && d.EOBI > 0m)
                .OrderBy(d => d.Employee.EmployeeCode)
                .Take(MaxReportRows + 1)
                .ToListAsync(ct);

            EnsureUnderRowCap(details.Count);

            decimal tEmp = 0m, tEr = 0m, tAll = 0m;
            var rows = new List<object?[]>(details.Count);

            foreach (var d in details)
            {
                decimal erShare = 0m;
                if (!string.IsNullOrWhiteSpace(d.BreakdownJson))
                {
                    var b = JsonSerializer.Deserialize<PayrollBreakdown>(d.BreakdownJson, PayrollRunService.JsonOpts);
                    if (b is not null) erShare = b.EobiEmployer;
                }
                decimal tot = d.EOBI + erShare;
                tEmp += d.EOBI;
                tEr += erShare;
                tAll += tot;

                rows.Add(new object?[]
                {
                    d.Employee.EmployeeCode,
                    $"{d.Employee.FirstName} {d.Employee.LastName}".Trim(),
                    d.Employee.CNIC,
                    d.EOBI,
                    erShare,
                    tot
                });
            }

            return new ReportTable
            {
                Key = "eobi",
                Title = "EOBI Contribution Schedule",
                Subtitle = $"{new DateTime(run.Year, run.Month, 1):MMMM yyyy} ({run.Status})",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("cnic", "CNIC", ReportColumnKind.Text),
                    new("emp", "Employee Share", ReportColumnKind.Money),
                    new("er", "Employer Share", ReportColumnKind.Money),
                    new("tot", "Total EOBI", ReportColumnKind.Money)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} employees", null, tEmp, tEr, tAll }
            };
        }

        private async Task<ReportTable> BuildSessiAsync(ReportParameters p, CancellationToken ct)
        {
            var run = await RequirePayrollRunAsync(p, ct);
            var details = await _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.Employee)
                .Where(d => d.PayrollRunId == run.Id && d.SESSI > 0m)
                .OrderBy(d => d.Employee.EmployeeCode)
                .Take(MaxReportRows + 1)
                .ToListAsync(ct);

            EnsureUnderRowCap(details.Count);

            var rows = details.Select(d => new object?[]
            {
                d.Employee.EmployeeCode,
                $"{d.Employee.FirstName} {d.Employee.LastName}".Trim(),
                d.Employee.CNIC,
                d.SESSI
            }).ToList();

            return new ReportTable
            {
                Key = "sessi",
                Title = "SESSI Contribution Schedule",
                Subtitle = $"{new DateTime(run.Year, run.Month, 1):MMMM yyyy} ({run.Status})",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("cnic", "CNIC", ReportColumnKind.Text),
                    new("sessi", "SESSI Amount", ReportColumnKind.Money)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} employees", null, details.Sum(d => d.SESSI) }
            };
        }

        private async Task<ReportTable> BuildFundsAsync(ReportParameters p, CancellationToken ct)
        {
            var run = await RequirePayrollRunAsync(p, ct);
            var details = await _db.PayrollDetails
                .AsNoTracking()
                .Include(d => d.Employee)
                .Where(d => d.PayrollRunId == run.Id)
                .OrderBy(d => d.Employee.EmployeeCode)
                .ToListAsync(ct);

            var rows = new List<object?[]>();
            decimal tEmp = 0m, tEr = 0m;

            foreach (var d in details)
            {
                if (string.IsNullOrWhiteSpace(d.BreakdownJson)) continue;
                var b = JsonSerializer.Deserialize<PayrollBreakdown>(d.BreakdownJson, PayrollRunService.JsonOpts);
                if (b is null) continue;

                foreach (var f in b.Funds)
                {
                    rows.Add(new object?[]
                    {
                        d.Employee.EmployeeCode,
                        $"{d.Employee.FirstName} {d.Employee.LastName}".Trim(),
                        f.Name,
                        f.EmployeePercent,
                        f.EmployeeAmount,
                        f.EmployerPercent,
                        f.EmployerAmount
                    });
                    tEmp += f.EmployeeAmount;
                    tEr += f.EmployerAmount;
                    EnsureUnderRowCap(rows.Count);
                }
            }

            return new ReportTable
            {
                Key = "funds",
                Title = "Provident / Welfare Funds Report",
                Subtitle = $"{new DateTime(run.Year, run.Month, 1):MMMM yyyy} ({run.Status})",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("fund", "Fund", ReportColumnKind.Text),
                    new("epct", "Emp %", ReportColumnKind.Number),
                    new("eamt", "Emp Amount", ReportColumnKind.Money),
                    new("rpct", "Employer %", ReportColumnKind.Number),
                    new("ramt", "Employer Amount", ReportColumnKind.Money)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} entries", null, null, tEmp, null, tEr }
            };
        }

        private async Task<ReportTable> BuildLoansAsync(ReportParameters p, CancellationToken ct)
        {
            var q = _db.Loans.AsNoTracking().Include(l => l.Employee).AsQueryable();
            if (!string.IsNullOrWhiteSpace(p.Status))
            {
                if (!Enum.TryParse<LoanStatus>(p.Status, true, out var st))
                    throw new ValidationException($"Invalid loan status '{p.Status}'.");
                q = q.Where(l => l.Status == st);
            }

            var loans = await q.OrderByDescending(l => l.IssueDate).Take(MaxReportRows + 1).ToListAsync(ct);
            EnsureUnderRowCap(loans.Count);

            decimal tLoan = 0m, tPaid = 0m, tRem = 0m;
            var rows = new List<object?[]>(loans.Count);
            foreach (var l in loans)
            {
                decimal paid = Math.Max(0m, l.LoanAmount - l.RemainingBalance);
                tLoan += l.LoanAmount;
                tPaid += paid;
                tRem += l.RemainingBalance;

                rows.Add(new object?[]
                {
                    l.Employee.EmployeeCode,
                    $"{l.Employee.FirstName} {l.Employee.LastName}".Trim(),
                    l.LoanAmount,
                    paid,
                    l.RemainingBalance,
                    l.RemainingInstallments,
                    l.Status.ToString(),
                    l.IssueDate.Date
                });
            }

            return new ReportTable
            {
                Key = "loans",
                Title = "Employee Loans Summary",
                Subtitle = string.IsNullOrWhiteSpace(p.Status) ? "All Loans" : $"Status: {p.Status}",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("amt", "Loan Amount", ReportColumnKind.Money),
                    new("paid", "Paid", ReportColumnKind.Money),
                    new("rem", "Remaining", ReportColumnKind.Money),
                    new("inst", "Remaining Inst", ReportColumnKind.Number),
                    new("status", "Status", ReportColumnKind.Text),
                    new("issue", "Issue Date", ReportColumnKind.Date)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} loans", tLoan, tPaid, tRem, null, null, null }
            };
        }

        private async Task<ReportTable> BuildAdvancesAsync(ReportParameters p, CancellationToken ct)
        {
            var q = _db.Advances.AsNoTracking().Include(a => a.Employee).AsQueryable();
            if (p.Year.HasValue)
                q = q.Where(a => a.RecoveryMonth.Year == p.Year.Value);
            if (!string.IsNullOrWhiteSpace(p.Status))
            {
                if (!Enum.TryParse<AdvanceStatus>(p.Status, true, out var st))
                    throw new ValidationException($"Invalid advance status '{p.Status}'.");
                q = q.Where(a => a.Status == st);
            }

            var advs = await q.OrderByDescending(a => a.RequestDate).Take(MaxReportRows + 1).ToListAsync(ct);
            EnsureUnderRowCap(advs.Count);

            var rows = advs.Select(a => new object?[]
            {
                a.Employee.EmployeeCode,
                $"{a.Employee.FirstName} {a.Employee.LastName}".Trim(),
                a.Amount,
                a.RequestDate.Date,
                a.RecoveryMonth.ToString("yyyy-MM", CultureInfo.InvariantCulture),
                a.Status.ToString(),
                a.IsRecovered ? "Yes" : "No"
            }).ToList();

            return new ReportTable
            {
                Key = "advances",
                Title = "Salary Advances Report",
                Subtitle = p.Year.HasValue ? $"Year {p.Year.Value}" : "All Years",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("amt", "Amount", ReportColumnKind.Money),
                    new("req", "Request Date", ReportColumnKind.Date),
                    new("rec", "Recovery Month", ReportColumnKind.Text),
                    new("status", "Status", ReportColumnKind.Text),
                    new("recovered", "Recovered", ReportColumnKind.Text)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} advances", advs.Sum(a => a.Amount), null, null, null, null }
            };
        }

        private async Task<ReportTable> BuildLeaveBalanceAsync(ReportParameters p, CancellationToken ct)
        {
            int year = p.Year ?? DateTime.UtcNow.Year;
            if (year < 2000 || year > 2100) throw new ValidationException("Year must be between 2000 and 2100.");

            var emps = await _db.Employees
                .AsNoTracking()
                .Where(e => e.IsActive && (!p.DepartmentId.HasValue || e.DepartmentId == p.DepartmentId.Value))
                .OrderBy(e => e.EmployeeCode)
                .Select(e => new { e.Id, e.EmployeeCode, Name = e.FirstName + " " + e.LastName, e.GradeId })
                .ToListAsync(ct);

            var leaveTypes = await _db.LeaveTypes.AsNoTracking().OrderBy(lt => lt.Name).ToListAsync(ct);
            var empIds = emps.Select(e => e.Id).ToList();

            var quotas = (await _db.GradeLeaves.AsNoTracking().ToListAsync(ct))
                .ToDictionary(g => (g.GradeId, g.LeaveTypeId), g => g.AnnualQuota);

            var usedMap = (await _db.EmployeeLeaves
                .AsNoTracking()
                .Where(l => empIds.Contains(l.EmployeeId) && l.StartDate.Year == year && l.Status == LeaveStatus.Approved)
                .GroupBy(l => new { l.EmployeeId, l.LeaveTypeId })
                .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Days = g.Sum(x => x.TotalDays) })
                .ToListAsync(ct))
                .ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Days);

            var pendingMap = (await _db.EmployeeLeaves
                .AsNoTracking()
                .Where(l => empIds.Contains(l.EmployeeId) && l.StartDate.Year == year && l.Status == LeaveStatus.Pending)
                .GroupBy(l => new { l.EmployeeId, l.LeaveTypeId })
                .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Days = g.Sum(x => x.TotalDays) })
                .ToListAsync(ct))
                .ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Days);

            var carriedMap = (await _db.LeaveForwards
                .AsNoTracking()
                .Where(lf => empIds.Contains(lf.EmployeeId) && lf.ToYear.Year == year)
                .GroupBy(lf => new { lf.EmployeeId, lf.LeaveTypeId })
                .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Days = g.Sum(x => x.CarriedDays) })
                .ToListAsync(ct))
                .ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Days);

            var encashMap = (await _db.LeaveEncashes
                .AsNoTracking()
                .Where(le => empIds.Contains(le.EmployeeId) && le.EncashDate.Year == year)
                .GroupBy(le => new { le.EmployeeId, le.LeaveTypeId })
                .Select(g => new { g.Key.EmployeeId, g.Key.LeaveTypeId, Days = g.Sum(x => x.Days) })
                .ToListAsync(ct))
                .ToDictionary(x => (x.EmployeeId, x.LeaveTypeId), x => x.Days);

            var rows = new List<object?[]>();
            decimal tEntitled = 0m, tUsed = 0m, tPend = 0m, tEnc = 0m, tRem = 0m;

            foreach (var emp in emps)
            {
                foreach (var lt in leaveTypes)
                {
                    decimal qDays = quotas.GetValueOrDefault((emp.GradeId, lt.Id), 0m);
                    decimal cf = carriedMap.GetValueOrDefault((emp.Id, lt.Id), 0m);
                    decimal entitled = qDays + cf;
                    decimal used = usedMap.GetValueOrDefault((emp.Id, lt.Id), 0m);
                    decimal pend = pendingMap.GetValueOrDefault((emp.Id, lt.Id), 0m);
                    decimal enc = encashMap.GetValueOrDefault((emp.Id, lt.Id), 0m);
                    decimal rem = Math.Max(0m, entitled - used - pend - enc);

                    if (entitled == 0m && used == 0m && pend == 0m && enc == 0m) continue;

                    tEntitled += entitled;
                    tUsed += used;
                    tPend += pend;
                    tEnc += enc;
                    tRem += rem;

                    rows.Add(new object?[] { emp.EmployeeCode, emp.Name, lt.Name, entitled, used, pend, enc, rem });
                    EnsureUnderRowCap(rows.Count);
                }
            }

            return new ReportTable
            {
                Key = "leave-balance",
                Title = "Employee Leave Balance Summary",
                Subtitle = $"Calendar Year {year}",
                Columns = new()
                {
                    new("code", "Code", ReportColumnKind.Text),
                    new("name", "Employee", ReportColumnKind.Text),
                    new("type", "Leave Type", ReportColumnKind.Text),
                    new("entitled", "Entitled", ReportColumnKind.Number),
                    new("used", "Used", ReportColumnKind.Number),
                    new("pending", "Pending", ReportColumnKind.Number),
                    new("encashed", "Encashed", ReportColumnKind.Number),
                    new("rem", "Remaining", ReportColumnKind.Number)
                },
                Rows = rows,
                Totals = new object?[] { "TOTAL", $"{rows.Count} records", null, tEntitled, tUsed, tPend, tEnc, tRem }
            };
        }

        private async Task<PayrollRun> RequirePayrollRunAsync(ReportParameters p, CancellationToken ct)
        {
            if (!p.RunId.HasValue || p.RunId.Value <= 0)
                throw new ValidationException("Parameter 'runId' is required for this report.");

            return await _db.PayrollRuns.AsNoTracking().FirstOrDefaultAsync(r => r.Id == p.RunId.Value, ct)
                ?? throw new NotFoundException(nameof(PayrollRun), p.RunId.Value);
        }

        private static (int Year, int Month, DateTime Start, DateTime End) RequireYearMonth(ReportParameters p)
        {
            int year = p.Year ?? DateTime.UtcNow.Year;
            int month = p.Month ?? DateTime.UtcNow.Month;
            if (year < 2000 || year > 2100) throw new ValidationException("Year must be between 2000 and 2100.");
            if (month < 1 || month > 12) throw new ValidationException("Month must be between 1 and 12.");
            var start = new DateTime(year, month, 1);
            var end = new DateTime(year, month, DateTime.DaysInMonth(year, month));
            return (year, month, start, end);
        }

        private static void EnsureUnderRowCap(int count)
        {
            if (count > MaxReportRows)
                throw new ValidationException("Too many rows; narrow your filters");
        }

        private static string BuildCacheKey(string key, ReportParameters p) =>
            $"rep:{key}:{p.Date?.ToString("yyyyMMdd")}:{p.Year}:{p.Month}:{p.RunId}:{p.DepartmentId}:{p.Status?.ToLowerInvariant()}";

        private int RequireUserId()
        {
            if (int.TryParse(_currentUser.UserId, out var id) && id > 0)
                return id;
            throw new UnauthorizedException("User identity is required.");
        }
    }
}
