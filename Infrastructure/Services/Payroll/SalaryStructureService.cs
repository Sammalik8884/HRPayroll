using Application.Common;
using Application.DTOs.Payroll;
using Application.Exceptions;
using Application.Interfaces;
using Application.Payroll;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Payroll
{
    public class SalaryStructureService : ISalaryStructureService
    {
        private readonly HRPayrollDbContext _db;
        private readonly PayrollInputLoader _loader;

        public SalaryStructureService(HRPayrollDbContext db, PayrollInputLoader loader)
        {
            _db = db;
            _loader = loader;
        }

        // ---- Allowance Overrides ----
        public async Task<List<EmployeeComponentOverrideDto>> GetAllowanceOverridesAsync(int employeeId, CancellationToken ct = default)
        {
            await EnsureEmployeeExistsAsync(employeeId, ct);
            return await _db.EmployeeAllowances
                .AsNoTracking()
                .Include(x => x.Allowance)
                .Where(x => x.EmployeeId == employeeId)
                .OrderBy(x => x.Allowance.Name)
                .Select(x => new EmployeeComponentOverrideDto
                {
                    Id = x.Id,
                    EmployeeId = x.EmployeeId,
                    ComponentId = x.AllowanceId,
                    ComponentName = x.Allowance.Name,
                    Amount = x.Amount
                }).ToListAsync(ct);
        }

        public async Task<EmployeeComponentOverrideDto> UpsertAllowanceOverrideAsync(int employeeId, UpsertEmployeeAllowanceOverrideDto dto, CancellationToken ct = default)
        {
            await EnsureEmployeeExistsAsync(employeeId, ct);
            var allowance = await _db.Allowances.AsNoTracking().FirstOrDefaultAsync(a => a.Id == dto.AllowanceId, ct)
                ?? throw new NotFoundException(nameof(Allowance), dto.AllowanceId);

            var existing = await _db.EmployeeAllowances
                .FirstOrDefaultAsync(x => x.EmployeeId == employeeId && x.AllowanceId == dto.AllowanceId, ct);

            if (existing is null)
            {
                existing = new EmployeeAllowance { EmployeeId = employeeId, AllowanceId = dto.AllowanceId, Amount = dto.Amount };
                await _db.EmployeeAllowances.AddAsync(existing, ct);
            }
            else
            {
                existing.Amount = dto.Amount;
            }

            await _db.SaveChangesAsync(ct);
            return new EmployeeComponentOverrideDto
            {
                Id = existing.Id,
                EmployeeId = employeeId,
                ComponentId = allowance.Id,
                ComponentName = allowance.Name,
                Amount = existing.Amount
            };
        }

        public async Task DeleteAllowanceOverrideAsync(int employeeId, int componentId, CancellationToken ct = default)
        {
            var existing = await _db.EmployeeAllowances
                .FirstOrDefaultAsync(x => x.EmployeeId == employeeId && x.AllowanceId == componentId, ct)
                ?? throw new NotFoundException(nameof(EmployeeAllowance), $"{employeeId}:{componentId}");

            _db.EmployeeAllowances.Remove(existing);
            await _db.SaveChangesAsync(ct);
        }

        // ---- Deduction Overrides ----
        public async Task<List<EmployeeComponentOverrideDto>> GetDeductionOverridesAsync(int employeeId, CancellationToken ct = default)
        {
            await EnsureEmployeeExistsAsync(employeeId, ct);
            return await _db.EmployeeDeductions
                .AsNoTracking()
                .Include(x => x.Deduction)
                .Where(x => x.EmployeeId == employeeId)
                .OrderBy(x => x.Deduction.Name)
                .Select(x => new EmployeeComponentOverrideDto
                {
                    Id = x.Id,
                    EmployeeId = x.EmployeeId,
                    ComponentId = x.DeductionId,
                    ComponentName = x.Deduction.Name,
                    Amount = x.Amount
                }).ToListAsync(ct);
        }

        public async Task<EmployeeComponentOverrideDto> UpsertDeductionOverrideAsync(int employeeId, UpsertEmployeeDeductionOverrideDto dto, CancellationToken ct = default)
        {
            await EnsureEmployeeExistsAsync(employeeId, ct);
            var deduction = await _db.Deductions.AsNoTracking().FirstOrDefaultAsync(d => d.Id == dto.DeductionId, ct)
                ?? throw new NotFoundException(nameof(Deduction), dto.DeductionId);

            var existing = await _db.EmployeeDeductions
                .FirstOrDefaultAsync(x => x.EmployeeId == employeeId && x.DeductionId == dto.DeductionId, ct);

            if (existing is null)
            {
                existing = new EmployeeDeduction { EmployeeId = employeeId, DeductionId = dto.DeductionId, Amount = dto.Amount };
                await _db.EmployeeDeductions.AddAsync(existing, ct);
            }
            else
            {
                existing.Amount = dto.Amount;
            }

            await _db.SaveChangesAsync(ct);
            return new EmployeeComponentOverrideDto
            {
                Id = existing.Id,
                EmployeeId = employeeId,
                ComponentId = deduction.Id,
                ComponentName = deduction.Name,
                Amount = existing.Amount
            };
        }

        public async Task DeleteDeductionOverrideAsync(int employeeId, int componentId, CancellationToken ct = default)
        {
            var existing = await _db.EmployeeDeductions
                .FirstOrDefaultAsync(x => x.EmployeeId == employeeId && x.DeductionId == componentId, ct)
                ?? throw new NotFoundException(nameof(EmployeeDeduction), $"{employeeId}:{componentId}");

            _db.EmployeeDeductions.Remove(existing);
            await _db.SaveChangesAsync(ct);
        }

        // ---- Fund Overrides ----
        public async Task<List<EmployeeFundOverrideDto>> GetFundOverridesAsync(int employeeId, CancellationToken ct = default)
        {
            await EnsureEmployeeExistsAsync(employeeId, ct);
            return await _db.EmployeeFunds
                .AsNoTracking()
                .Include(x => x.Fund)
                .Where(x => x.EmployeeId == employeeId)
                .OrderBy(x => x.Fund.Name)
                .Select(x => new EmployeeFundOverrideDto
                {
                    Id = x.Id,
                    EmployeeId = x.EmployeeId,
                    FundId = x.FundId,
                    FundName = x.Fund.Name,
                    EmployeeSharePercent = x.EmployeeSharePercent,
                    EmployerSharePercent = x.EmployerSharePercent
                }).ToListAsync(ct);
        }

        public async Task<EmployeeFundOverrideDto> UpsertFundOverrideAsync(int employeeId, UpsertEmployeeFundOverrideDto dto, CancellationToken ct = default)
        {
            await EnsureEmployeeExistsAsync(employeeId, ct);
            var fund = await _db.Funds.AsNoTracking().FirstOrDefaultAsync(f => f.Id == dto.FundId, ct)
                ?? throw new NotFoundException(nameof(Fund), dto.FundId);

            var existing = await _db.EmployeeFunds
                .FirstOrDefaultAsync(x => x.EmployeeId == employeeId && x.FundId == dto.FundId, ct);

            if (existing is null)
            {
                existing = new EmployeeFund
                {
                    EmployeeId = employeeId,
                    FundId = dto.FundId,
                    EmployeeSharePercent = dto.EmployeeSharePercent,
                    EmployerSharePercent = dto.EmployerSharePercent
                };
                await _db.EmployeeFunds.AddAsync(existing, ct);
            }
            else
            {
                existing.EmployeeSharePercent = dto.EmployeeSharePercent;
                existing.EmployerSharePercent = dto.EmployerSharePercent;
            }

            await _db.SaveChangesAsync(ct);
            return new EmployeeFundOverrideDto
            {
                Id = existing.Id,
                EmployeeId = employeeId,
                FundId = fund.Id,
                FundName = fund.Name,
                EmployeeSharePercent = existing.EmployeeSharePercent,
                EmployerSharePercent = existing.EmployerSharePercent
            };
        }

        public async Task DeleteFundOverrideAsync(int employeeId, int componentId, CancellationToken ct = default)
        {
            var existing = await _db.EmployeeFunds
                .FirstOrDefaultAsync(x => x.EmployeeId == employeeId && x.FundId == componentId, ct)
                ?? throw new NotFoundException(nameof(EmployeeFund), $"{employeeId}:{componentId}");

            _db.EmployeeFunds.Remove(existing);
            await _db.SaveChangesAsync(ct);
        }

        // ---- Month Additions (always insert new row with normalized Day 1) ----
        public async Task<PagedResult<MonthAdditionDto>> GetMonthAllowancesAsync(MonthComponentQuery query, CancellationToken ct = default)
        {
            var q = _db.MonthAllowances.AsNoTracking().Include(x => x.Employee).Include(x => x.Allowance).AsQueryable();
            if (query.EmployeeId.HasValue) q = q.Where(x => x.EmployeeId == query.EmployeeId.Value);
            if (query.Year.HasValue) q = q.Where(x => x.Month.Year == query.Year.Value);
            if (query.Month.HasValue) q = q.Where(x => x.Month.Month == query.Month.Value);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(x => x.Employee.EmployeeCode.ToLower().Contains(s)
                    || (x.Employee.FirstName + " " + x.Employee.LastName).ToLower().Contains(s)
                    || x.Allowance.Name.ToLower().Contains(s));
            }
            q = q.OrderByDescending(x => x.Month).ThenByDescending(x => x.Id);

            return await q.Select(x => new MonthAdditionDto
            {
                Id = x.Id,
                EmployeeId = x.EmployeeId,
                EmployeeCode = x.Employee.EmployeeCode,
                EmployeeName = x.Employee.FirstName + " " + x.Employee.LastName,
                ComponentId = x.AllowanceId,
                ComponentName = x.Allowance.Name,
                Month = x.Month,
                Year = x.Month.Year,
                MonthNumber = x.Month.Month,
                Amount = x.Amount
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<MonthAdditionDto> CreateMonthAllowanceAsync(CreateMonthAdditionDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == dto.EmployeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), dto.EmployeeId);
            var item = await _db.Allowances.AsNoTracking().FirstOrDefaultAsync(a => a.Id == dto.ComponentId, ct)
                ?? throw new NotFoundException(nameof(Allowance), dto.ComponentId);

            var entity = new MonthAllowance
            {
                EmployeeId = emp.Id,
                AllowanceId = item.Id,
                Month = new DateTime(dto.Year, dto.Month, 1),
                Amount = dto.Amount
            };
            await _db.MonthAllowances.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new MonthAdditionDto
            {
                Id = entity.Id,
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                ComponentId = item.Id,
                ComponentName = item.Name,
                Month = entity.Month,
                Year = entity.Month.Year,
                MonthNumber = entity.Month.Month,
                Amount = entity.Amount
            };
        }

        public async Task DeleteMonthAllowanceAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.MonthAllowances.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(MonthAllowance), id);
            _db.MonthAllowances.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }

        public async Task<PagedResult<MonthAdditionDto>> GetMonthDeductionsAsync(MonthComponentQuery query, CancellationToken ct = default)
        {
            var q = _db.MonthDeductions.AsNoTracking().Include(x => x.Employee).Include(x => x.Deduction).AsQueryable();
            if (query.EmployeeId.HasValue) q = q.Where(x => x.EmployeeId == query.EmployeeId.Value);
            if (query.Year.HasValue) q = q.Where(x => x.Month.Year == query.Year.Value);
            if (query.Month.HasValue) q = q.Where(x => x.Month.Month == query.Month.Value);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(x => x.Employee.EmployeeCode.ToLower().Contains(s)
                    || (x.Employee.FirstName + " " + x.Employee.LastName).ToLower().Contains(s)
                    || x.Deduction.Name.ToLower().Contains(s));
            }
            q = q.OrderByDescending(x => x.Month).ThenByDescending(x => x.Id);

            return await q.Select(x => new MonthAdditionDto
            {
                Id = x.Id,
                EmployeeId = x.EmployeeId,
                EmployeeCode = x.Employee.EmployeeCode,
                EmployeeName = x.Employee.FirstName + " " + x.Employee.LastName,
                ComponentId = x.DeductionId,
                ComponentName = x.Deduction.Name,
                Month = x.Month,
                Year = x.Month.Year,
                MonthNumber = x.Month.Month,
                Amount = x.Amount
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<MonthAdditionDto> CreateMonthDeductionAsync(CreateMonthAdditionDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == dto.EmployeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), dto.EmployeeId);
            var item = await _db.Deductions.AsNoTracking().FirstOrDefaultAsync(d => d.Id == dto.ComponentId, ct)
                ?? throw new NotFoundException(nameof(Deduction), dto.ComponentId);

            var entity = new MonthDeduction
            {
                EmployeeId = emp.Id,
                DeductionId = item.Id,
                Month = new DateTime(dto.Year, dto.Month, 1),
                Amount = dto.Amount
            };
            await _db.MonthDeductions.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new MonthAdditionDto
            {
                Id = entity.Id,
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                ComponentId = item.Id,
                ComponentName = item.Name,
                Month = entity.Month,
                Year = entity.Month.Year,
                MonthNumber = entity.Month.Month,
                Amount = entity.Amount
            };
        }

        public async Task DeleteMonthDeductionAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.MonthDeductions.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(MonthDeduction), id);
            _db.MonthDeductions.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }

        public async Task<PagedResult<MonthAdditionDto>> GetMonthFundsAsync(MonthComponentQuery query, CancellationToken ct = default)
        {
            var q = _db.MonthFunds.AsNoTracking().Include(x => x.Employee).Include(x => x.Fund).AsQueryable();
            if (query.EmployeeId.HasValue) q = q.Where(x => x.EmployeeId == query.EmployeeId.Value);
            if (query.Year.HasValue) q = q.Where(x => x.Month.Year == query.Year.Value);
            if (query.Month.HasValue) q = q.Where(x => x.Month.Month == query.Month.Value);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(x => x.Employee.EmployeeCode.ToLower().Contains(s)
                    || (x.Employee.FirstName + " " + x.Employee.LastName).ToLower().Contains(s)
                    || x.Fund.Name.ToLower().Contains(s));
            }
            q = q.OrderByDescending(x => x.Month).ThenByDescending(x => x.Id);

            return await q.Select(x => new MonthAdditionDto
            {
                Id = x.Id,
                EmployeeId = x.EmployeeId,
                EmployeeCode = x.Employee.EmployeeCode,
                EmployeeName = x.Employee.FirstName + " " + x.Employee.LastName,
                ComponentId = x.FundId,
                ComponentName = x.Fund.Name,
                Month = x.Month,
                Year = x.Month.Year,
                MonthNumber = x.Month.Month,
                Amount = x.Amount
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<MonthAdditionDto> CreateMonthFundAsync(CreateMonthAdditionDto dto, CancellationToken ct = default)
        {
            var emp = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == dto.EmployeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), dto.EmployeeId);
            var item = await _db.Funds.AsNoTracking().FirstOrDefaultAsync(f => f.Id == dto.ComponentId, ct)
                ?? throw new NotFoundException(nameof(Fund), dto.ComponentId);

            var entity = new MonthFund
            {
                EmployeeId = emp.Id,
                FundId = item.Id,
                Month = new DateTime(dto.Year, dto.Month, 1),
                Amount = dto.Amount
            };
            await _db.MonthFunds.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new MonthAdditionDto
            {
                Id = entity.Id,
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                ComponentId = item.Id,
                ComponentName = item.Name,
                Month = entity.Month,
                Year = entity.Month.Year,
                MonthNumber = entity.Month.Month,
                Amount = entity.Amount
            };
        }

        public async Task DeleteMonthFundAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.MonthFunds.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(MonthFund), id);
            _db.MonthFunds.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }

        // ---- Salary Structure Preview ----
        public async Task<SalaryStructureDto> GetSalaryStructureAsync(int employeeId, int year, int month, CancellationToken ct = default)
        {
            if (year < 2000 || year > 2100) throw new ValidationException("Year must be between 2000 and 2100.");
            if (month < 1 || month > 12) throw new ValidationException("Month must be between 1 and 12.");

            var emp = await _db.Employees
                .AsNoTracking()
                .Include(e => e.Grade)
                .FirstOrDefaultAsync(e => e.Id == employeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), employeeId);

            var monthStart = new DateTime(year, month, 1);
            var loaded = await _loader.LoadComponentsAsync(
                new[] { emp.Id },
                new Dictionary<int, int> { { emp.Id, emp.GradeId } },
                monthStart,
                ct);

            var allowances = loaded.AllowancesByEmployee[emp.Id];
            var deductions = loaded.DeductionsByEmployee[emp.Id];
            var resolvedFunds = loaded.FundsByEmployee[emp.Id];

            var fundAmounts = resolvedFunds.Select(f =>
            {
                decimal empAmt = PayrollContext.RoundMoney((emp.BasicSalary * f.EmployeePercent / 100m) + f.MonthAddition);
                decimal erAmt = PayrollContext.RoundMoney(emp.BasicSalary * f.EmployerPercent / 100m);
                return new ResolvedFundAmount(
                    f.FundId,
                    f.Name,
                    f.EmployeePercent,
                    f.EmployerPercent,
                    f.MonthAddition,
                    empAmt,
                    erAmt,
                    f.IsOverridden);
            }).ToList();

            var otRule = await _db.OvertimeRules
                .AsNoTracking()
                .Where(o => o.GradeId == emp.GradeId)
                .Select(o => new OvertimeRuleInput(o.Multiplier, o.MinOTHours, o.MaxOTHours))
                .FirstOrDefaultAsync(ct);

            decimal totalAllowances = PayrollContext.RoundMoney(allowances.Sum(a => a.FinalAmount));
            decimal totalDeductions = PayrollContext.RoundMoney(deductions.Sum(d => d.FinalAmount));
            decimal fundEmp = PayrollContext.RoundMoney(fundAmounts.Sum(f => f.EmployeeAmount));
            decimal fundEr = PayrollContext.RoundMoney(fundAmounts.Sum(f => f.EmployerAmount));

            return new SalaryStructureDto
            {
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = $"{emp.FirstName} {emp.LastName}".Trim(),
                GradeId = emp.GradeId,
                GradeName = emp.Grade?.Name ?? string.Empty,
                BasicSalary = emp.BasicSalary,
                Year = year,
                Month = month,
                Allowances = allowances,
                Deductions = deductions,
                Funds = fundAmounts,
                OvertimeRule = otRule,
                TotalAllowances = totalAllowances,
                TotalDeductions = totalDeductions,
                FundEmployee = fundEmp,
                FundEmployer = fundEr,
                EstimatedGross = PayrollContext.RoundMoney(emp.BasicSalary + totalAllowances)
            };
        }

        private async Task EnsureEmployeeExistsAsync(int employeeId, CancellationToken ct)
        {
            if (!await _db.Employees.AsNoTracking().AnyAsync(e => e.Id == employeeId, ct))
                throw new NotFoundException(nameof(Employee), employeeId);
        }
    }
}
