using Application.Calculators;
using Application.Interfaces;
using Application.Payroll;
using Domain.Entities;
using Domain.Enums;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Payroll
{
    public sealed record ResolvedPayrollComponents(
        Dictionary<int, List<ResolvedComponent>> AllowancesByEmployee,
        Dictionary<int, List<ResolvedComponent>> DeductionsByEmployee,
        Dictionary<int, List<ResolvedFund>> FundsByEmployee);

    public sealed record LoadedEmployeeContext(
        Employee Employee,
        PayrollContext Context);

    /// <summary>
    /// Batch-loads payroll inputs in set-based queries (never per-employee loops) before parallel calculation.
    /// </summary>
    public class PayrollInputLoader
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;
        private readonly IWorkCalendarService _calendar;

        public PayrollInputLoader(
            HRPayrollDbContext db,
            ISettingsService settings,
            IWorkCalendarService calendar)
        {
            _db = db;
            _settings = settings;
            _calendar = calendar;
        }

        public async Task<ResolvedPayrollComponents> LoadComponentsAsync(
            IReadOnlyCollection<int> employeeIds,
            IReadOnlyDictionary<int, int> employeeToGrade,
            DateTime monthStart,
            CancellationToken ct = default)
        {
            var normalizedMonth = new DateTime(monthStart.Year, monthStart.Month, 1);
            var gradeIds = employeeToGrade.Values.Distinct().ToList();

            var activeAllowances = await _db.Allowances
                .AsNoTracking()
                .Where(a => a.IsActive)
                .ToDictionaryAsync(a => a.Id, a => a.Name, ct);

            var activeDeductions = await _db.Deductions
                .AsNoTracking()
                .Where(d => d.IsActive)
                .ToDictionaryAsync(d => d.Id, d => d.Name, ct);

            var activeFunds = await _db.Funds
                .AsNoTracking()
                .Where(f => f.IsActive)
                .ToDictionaryAsync(f => f.Id, f => f.Name, ct);

            var gradeAllowances = await _db.GradeAllowances
                .AsNoTracking()
                .Where(x => gradeIds.Contains(x.GradeId) && !x.Allowance.IsDeleted && x.Allowance.IsActive)
                .Select(x => new { x.GradeId, x.AllowanceId, x.Amount })
                .ToListAsync(ct);

            var empAllowances = await _db.EmployeeAllowances
                .AsNoTracking()
                .Where(x => employeeIds.Contains(x.EmployeeId) && !x.Allowance.IsDeleted && x.Allowance.IsActive)
                .Select(x => new { x.EmployeeId, x.AllowanceId, x.Amount })
                .ToListAsync(ct);

            var monthAllowances = await _db.MonthAllowances
                .AsNoTracking()
                .Where(x => employeeIds.Contains(x.EmployeeId) && x.Month == normalizedMonth && !x.Allowance.IsDeleted && x.Allowance.IsActive)
                .Select(x => new { x.EmployeeId, x.AllowanceId, x.Amount })
                .ToListAsync(ct);

            var gradeDeductions = await _db.GradeDeductions
                .AsNoTracking()
                .Where(x => gradeIds.Contains(x.GradeId) && !x.Deduction.IsDeleted && x.Deduction.IsActive)
                .Select(x => new { x.GradeId, x.DeductionId, x.Amount })
                .ToListAsync(ct);

            var empDeductions = await _db.EmployeeDeductions
                .AsNoTracking()
                .Where(x => employeeIds.Contains(x.EmployeeId) && !x.Deduction.IsDeleted && x.Deduction.IsActive)
                .Select(x => new { x.EmployeeId, x.DeductionId, x.Amount })
                .ToListAsync(ct);

            var monthDeductions = await _db.MonthDeductions
                .AsNoTracking()
                .Where(x => employeeIds.Contains(x.EmployeeId) && x.Month == normalizedMonth && !x.Deduction.IsDeleted && x.Deduction.IsActive)
                .Select(x => new { x.EmployeeId, x.DeductionId, x.Amount })
                .ToListAsync(ct);

            var gradeFunds = await _db.GradeFunds
                .AsNoTracking()
                .Where(x => gradeIds.Contains(x.GradeId) && !x.Fund.IsDeleted && x.Fund.IsActive)
                .Select(x => new { x.GradeId, x.FundId, x.EmployeeSharePercent, x.EmployerSharePercent })
                .ToListAsync(ct);

            var empFunds = await _db.EmployeeFunds
                .AsNoTracking()
                .Where(x => employeeIds.Contains(x.EmployeeId) && !x.Fund.IsDeleted && x.Fund.IsActive)
                .Select(x => new { x.EmployeeId, x.FundId, x.EmployeeSharePercent, x.EmployerSharePercent })
                .ToListAsync(ct);

            var monthFunds = await _db.MonthFunds
                .AsNoTracking()
                .Where(x => employeeIds.Contains(x.EmployeeId) && x.Month == normalizedMonth && !x.Fund.IsDeleted && x.Fund.IsActive)
                .Select(x => new { x.EmployeeId, x.FundId, x.Amount })
                .ToListAsync(ct);

            var allowancesByEmp = new Dictionary<int, List<ResolvedComponent>>();
            var deductionsByEmp = new Dictionary<int, List<ResolvedComponent>>();
            var fundsByEmp = new Dictionary<int, List<ResolvedFund>>();

            foreach (var empId in employeeIds)
            {
                var gradeId = employeeToGrade[empId];

                allowancesByEmp[empId] = SalaryStructureResolver.ResolveComponents(
                    gradeAllowances.Where(x => x.GradeId == gradeId).Select(x => (x.AllowanceId, x.Amount)),
                    empAllowances.Where(x => x.EmployeeId == empId).Select(x => (x.AllowanceId, x.Amount)),
                    monthAllowances.Where(x => x.EmployeeId == empId).Select(x => (x.AllowanceId, x.Amount)),
                    activeAllowances);

                deductionsByEmp[empId] = SalaryStructureResolver.ResolveComponents(
                    gradeDeductions.Where(x => x.GradeId == gradeId).Select(x => (x.DeductionId, x.Amount)),
                    empDeductions.Where(x => x.EmployeeId == empId).Select(x => (x.DeductionId, x.Amount)),
                    monthDeductions.Where(x => x.EmployeeId == empId).Select(x => (x.DeductionId, x.Amount)),
                    activeDeductions);

                fundsByEmp[empId] = SalaryStructureResolver.ResolveFunds(
                    gradeFunds.Where(x => x.GradeId == gradeId).Select(x => (x.FundId, x.EmployeeSharePercent, x.EmployerSharePercent)),
                    empFunds.Where(x => x.EmployeeId == empId).Select(x => (x.FundId, x.EmployeeSharePercent, x.EmployerSharePercent)),
                    monthFunds.Where(x => x.EmployeeId == empId).Select(x => (x.FundId, x.Amount)),
                    activeFunds);
            }

            return new ResolvedPayrollComponents(allowancesByEmp, deductionsByEmp, fundsByEmp);
        }

        public async Task<PayrollSettings> LoadSettingsAsync(CancellationToken ct = default)
        {
            return new PayrollSettings
            {
                DaysBasis = await _settings.GetDecimalAsync("Payroll.DaysBasis", 30m, ct),
                DailyHours = await _settings.GetDecimalAsync("Payroll.DailyHours", 8m, ct),
                LateDaysPerAbsent = await _settings.GetIntAsync("Payroll.LateDaysPerAbsent", 3, ct),
                AllowNegativeNet = await _settings.GetBoolAsync("Payroll.AllowNegativeNet", false, ct),
                EobiEnabled = await _settings.GetBoolAsync("EOBI.Enabled", true, ct),
                EobiEmployeeRate = await _settings.GetDecimalAsync("EOBI.EmployeeRate", 0.01m, ct),
                EobiEmployerRate = await _settings.GetDecimalAsync("EOBI.EmployerRate", 0.05m, ct),
                MinimumWage = await _settings.GetDecimalAsync("EOBI.MinimumWage", 37000m, ct),
                SessiEnabled = await _settings.GetBoolAsync("SESSI.Enabled", false, ct),
                SessiRate = await _settings.GetDecimalAsync("SESSI.Rate", 0.06m, ct)
            };
        }

        public async Task<List<LoadedEmployeeContext>> BuildContextsAsync(
            int year,
            int month,
            IReadOnlyCollection<int>? employeeIds = null,
            decimal? basicOverride = null,
            CancellationToken ct = default,
            int? companyId = null)
        {
            var monthStart = new DateTime(year, month, 1);
            var monthEnd = new DateTime(year, month, DateTime.DaysInMonth(year, month));

            var empQuery = _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Include(e => e.Designation)
                .Include(e => e.Grade)
                .Where(e => e.IsActive
                    && e.JoiningDate <= monthEnd
                    && (e.ResignationDate == null || e.ResignationDate >= monthStart)
                    && (e.TerminationDate == null || e.TerminationDate >= monthStart));

            if (companyId.HasValue)
                empQuery = empQuery.Where(e => e.CompanyId == companyId.Value);

            if (employeeIds is not null && employeeIds.Count > 0)
            {
                empQuery = empQuery.Where(e => employeeIds.Contains(e.Id));
            }

            var employees = await empQuery.OrderBy(e => e.Id).ToListAsync(ct);
            if (employees.Count == 0)
                return new List<LoadedEmployeeContext>();

            var empIdList = employees.Select(e => e.Id).ToList();
            var empToGrade = employees.ToDictionary(e => e.Id, e => e.GradeId);
            var gradeIds = empToGrade.Values.Distinct().ToList();

            var settings = await LoadSettingsAsync(ct);
            var components = await LoadComponentsAsync(empIdList, empToGrade, monthStart, ct);

            // Attendance summary in one GroupBy query per (EmployeeId, Status)
            var attGroups = await _db.Attendances
                .AsNoTracking()
                .Where(a => empIdList.Contains(a.EmployeeId) && a.AttendanceDate >= monthStart && a.AttendanceDate <= monthEnd)
                .GroupBy(a => new { a.EmployeeId, a.Status })
                .Select(g => new
                {
                    g.Key.EmployeeId,
                    g.Key.Status,
                    Count = g.Count(),
                    OtHours = g.Sum(x => x.OTHours ?? 0m)
                })
                .ToListAsync(ct);

            var attByEmp = attGroups.GroupBy(x => x.EmployeeId).ToDictionary(g => g.Key, g => g.ToList());

            // Unpaid leaves overlapping [monthStart, monthEnd]
            var (weekends, holidays) = await _calendar.GetCalendarAsync(monthStart, monthEnd, ct);
            var holidaySet = holidays.Keys.ToHashSet();

            var unpaidLeaves = await _db.EmployeeLeaves
                .AsNoTracking()
                .Include(l => l.LeaveType)
                .Where(l => empIdList.Contains(l.EmployeeId)
                    && l.Status == LeaveStatus.Approved
                    && !l.LeaveType.IsPaid
                    && l.StartDate <= monthEnd
                    && l.EndDate >= monthStart)
                .Select(l => new { l.EmployeeId, l.StartDate, l.EndDate, l.IsHalfDay })
                .ToListAsync(ct);

            var unpaidByEmp = new Dictionary<int, decimal>();
            foreach (var l in unpaidLeaves)
            {
                decimal days;
                if (l.IsHalfDay)
                {
                    days = 0.5m;
                }
                else
                {
                    var clippedStart = l.StartDate.Date < monthStart ? monthStart : l.StartDate.Date;
                    var clippedEnd = l.EndDate.Date > monthEnd ? monthEnd : l.EndDate.Date;
                    days = BusinessDayCalculator.CountBusinessDays(clippedStart, clippedEnd, false, weekends, holidaySet);
                }

                unpaidByEmp[l.EmployeeId] = unpaidByEmp.GetValueOrDefault(l.EmployeeId) + days;
            }

            // Overtime rules by grade
            var otRules = await _db.OvertimeRules
                .AsNoTracking()
                .Where(o => gradeIds.Contains(o.GradeId))
                .ToDictionaryAsync(o => o.GradeId, o => new OvertimeRuleInput(o.Multiplier, o.MinOTHours, o.MaxOTHours), ct);

            // Loans: Active loans and earliest due unpaid unwaived installment <= monthEnd
            var activeLoans = await _db.Loans
                .AsNoTracking()
                .Where(l => empIdList.Contains(l.EmployeeId) && l.Status == LoanStatus.Active)
                .Select(l => new { l.Id, l.EmployeeId })
                .ToListAsync(ct);

            var activeLoanIds = activeLoans.Select(l => l.Id).ToList();
            var loanToEmp = activeLoans.ToDictionary(l => l.Id, l => l.EmployeeId);

            var dueInstallments = activeLoanIds.Count == 0
                ? new List<LoanInstallment>()
                : await _db.LoanInstallments
                    .AsNoTracking()
                    .Where(i => activeLoanIds.Contains(i.LoanId) && !i.IsPaid && !i.IsWaived && i.DueDate <= monthEnd)
                    .OrderBy(i => i.DueDate).ThenBy(i => i.InstallmentNumber)
                    .ToListAsync(ct);

            var loanInstByEmp = new Dictionary<int, LoanInstallmentInput>();
            foreach (var inst in dueInstallments)
            {
                if (loanToEmp.TryGetValue(inst.LoanId, out var empId) && !loanInstByEmp.ContainsKey(empId))
                {
                    loanInstByEmp[empId] = new LoanInstallmentInput(inst.Id, inst.LoanId, inst.Amount);
                }
            }

            // Advances: Approved, !IsRecovered, RecoveryMonth <= monthStart
            var advances = await _db.Advances
                .AsNoTracking()
                .Where(a => empIdList.Contains(a.EmployeeId)
                    && a.Status == AdvanceStatus.Approved
                    && !a.IsRecovered
                    && a.RecoveryMonth <= monthStart)
                .Select(a => new { a.Id, a.EmployeeId, a.Amount })
                .ToListAsync(ct);

            var advByEmp = advances.GroupBy(a => a.EmployeeId)
                .ToDictionary(g => g.Key, g => g.Select(x => (x.Id, x.Amount)).ToList());

            // Leave encashments: !IsPaid && PayrollRunId == null && EncashDate <= monthEnd
            var encashes = await _db.LeaveEncashes
                .AsNoTracking()
                .Where(le => empIdList.Contains(le.EmployeeId)
                    && !le.IsPaid
                    && le.PayrollRunId == null
                    && le.EncashDate <= monthEnd)
                .Select(le => new { le.Id, le.EmployeeId, le.Amount })
                .ToListAsync(ct);

            var encashByEmp = encashes.GroupBy(x => x.EmployeeId)
                .ToDictionary(g => g.Key, g => g.Select(x => (x.Id, x.Amount)).ToList());

            var result = new List<LoadedEmployeeContext>(employees.Count);
            foreach (var emp in employees)
            {
                attByEmp.TryGetValue(emp.Id, out var empAtt);
                empAtt ??= new();

                int present = empAtt.Where(x => x.Status == AttendanceStatus.Present).Sum(x => x.Count);
                int late = empAtt.Where(x => x.Status == AttendanceStatus.Late).Sum(x => x.Count);
                int half = empAtt.Where(x => x.Status == AttendanceStatus.HalfDay).Sum(x => x.Count);
                int absent = empAtt.Where(x => x.Status == AttendanceStatus.Absent).Sum(x => x.Count);
                decimal otHours = empAtt.Sum(x => x.OtHours);

                otRules.TryGetValue(emp.GradeId, out var otRule);
                loanInstByEmp.TryGetValue(emp.Id, out var loanInst);
                advByEmp.TryGetValue(emp.Id, out var empAdvs);
                encashByEmp.TryGetValue(emp.Id, out var empEncashes);

                var ctx = new PayrollContext
                {
                    EmployeeId = emp.Id,
                    BasicSalary = basicOverride ?? emp.BasicSalary,
                    Settings = settings,
                    Attendance = new AttendanceInput(
                        present,
                        late,
                        half,
                        absent,
                        otHours,
                        unpaidByEmp.GetValueOrDefault(emp.Id, 0m)),
                    OvertimeRule = otRule,
                    Allowances = components.AllowancesByEmployee[emp.Id],
                    Deductions = components.DeductionsByEmployee[emp.Id],
                    Funds = components.FundsByEmployee[emp.Id],
                    LeaveEncashments = empEncashes ?? new(),
                    LoanInstallment = loanInst,
                    Advances = empAdvs ?? new()
                };

                result.Add(new LoadedEmployeeContext(emp, ctx));
            }

            return result;
        }
    }
}
