using Application.Common;
using Application.DTOs.Payroll;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Payroll
{
    public class PayrollComponentService : IPayrollComponentService
    {
        private readonly HRPayrollDbContext _db;

        public PayrollComponentService(HRPayrollDbContext db)
        {
            _db = db;
        }

        // ---- Allowances ----
        public async Task<PagedResult<PayrollComponentDto>> GetAllowancesAsync(ComponentQuery query, CancellationToken ct = default)
        {
            var q = _db.Allowances.AsNoTracking().AsQueryable();
            if (query.ActiveOnly) q = q.Where(x => x.IsActive);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(x => x.Name.ToLower().Contains(s) || x.Description.ToLower().Contains(s));
            }
            q = q.OrderBy(x => x.Name);
            return await q.Select(x => new PayrollComponentDto
            {
                Id = x.Id,
                Name = x.Name,
                Description = x.Description,
                IsActive = x.IsActive
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<PayrollComponentDto> GetAllowanceAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Allowances.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Allowance), id);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task<PayrollComponentDto> CreateAllowanceAsync(SavePayrollComponentDto dto, CancellationToken ct = default)
        {
            var name = dto.Name.Trim();
            if (await _db.Allowances.AnyAsync(x => x.Name.ToLower() == name.ToLower(), ct))
                throw new ConflictException($"Allowance '{name}' already exists.");

            var entity = new Allowance { Name = name, Description = dto.Description?.Trim() ?? string.Empty, IsActive = dto.IsActive };
            await _db.Allowances.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task<PayrollComponentDto> UpdateAllowanceAsync(int id, SavePayrollComponentDto dto, CancellationToken ct = default)
        {
            var entity = await _db.Allowances.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Allowance), id);

            var name = dto.Name.Trim();
            if (await _db.Allowances.AnyAsync(x => x.Name.ToLower() == name.ToLower() && x.Id != id, ct))
                throw new ConflictException($"Allowance '{name}' already exists.");

            entity.Name = name;
            entity.Description = dto.Description?.Trim() ?? string.Empty;
            entity.IsActive = dto.IsActive;
            await _db.SaveChangesAsync(ct);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task DeleteAllowanceAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Allowances.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Allowance), id);
            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }

        // ---- Deductions ----
        public async Task<PagedResult<PayrollComponentDto>> GetDeductionsAsync(ComponentQuery query, CancellationToken ct = default)
        {
            var q = _db.Deductions.AsNoTracking().AsQueryable();
            if (query.ActiveOnly) q = q.Where(x => x.IsActive);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(x => x.Name.ToLower().Contains(s) || x.Description.ToLower().Contains(s));
            }
            q = q.OrderBy(x => x.Name);
            return await q.Select(x => new PayrollComponentDto
            {
                Id = x.Id,
                Name = x.Name,
                Description = x.Description,
                IsActive = x.IsActive
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<PayrollComponentDto> GetDeductionAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Deductions.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Deduction), id);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task<PayrollComponentDto> CreateDeductionAsync(SavePayrollComponentDto dto, CancellationToken ct = default)
        {
            var name = dto.Name.Trim();
            if (await _db.Deductions.AnyAsync(x => x.Name.ToLower() == name.ToLower(), ct))
                throw new ConflictException($"Deduction '{name}' already exists.");

            var entity = new Deduction { Name = name, Description = dto.Description?.Trim() ?? string.Empty, IsActive = dto.IsActive };
            await _db.Deductions.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task<PayrollComponentDto> UpdateDeductionAsync(int id, SavePayrollComponentDto dto, CancellationToken ct = default)
        {
            var entity = await _db.Deductions.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Deduction), id);

            var name = dto.Name.Trim();
            if (await _db.Deductions.AnyAsync(x => x.Name.ToLower() == name.ToLower() && x.Id != id, ct))
                throw new ConflictException($"Deduction '{name}' already exists.");

            entity.Name = name;
            entity.Description = dto.Description?.Trim() ?? string.Empty;
            entity.IsActive = dto.IsActive;
            await _db.SaveChangesAsync(ct);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task DeleteDeductionAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Deductions.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Deduction), id);
            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }

        // ---- Funds ----
        public async Task<PagedResult<PayrollComponentDto>> GetFundsAsync(ComponentQuery query, CancellationToken ct = default)
        {
            var q = _db.Funds.AsNoTracking().AsQueryable();
            if (query.ActiveOnly) q = q.Where(x => x.IsActive);
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(x => x.Name.ToLower().Contains(s) || x.Description.ToLower().Contains(s));
            }
            q = q.OrderBy(x => x.Name);
            return await q.Select(x => new PayrollComponentDto
            {
                Id = x.Id,
                Name = x.Name,
                Description = x.Description,
                IsActive = x.IsActive
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<PayrollComponentDto> GetFundAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Funds.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Fund), id);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task<PayrollComponentDto> CreateFundAsync(SavePayrollComponentDto dto, CancellationToken ct = default)
        {
            var name = dto.Name.Trim();
            if (await _db.Funds.AnyAsync(x => x.Name.ToLower() == name.ToLower(), ct))
                throw new ConflictException($"Fund '{name}' already exists.");

            var entity = new Fund { Name = name, Description = dto.Description?.Trim() ?? string.Empty, IsActive = dto.IsActive };
            await _db.Funds.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task<PayrollComponentDto> UpdateFundAsync(int id, SavePayrollComponentDto dto, CancellationToken ct = default)
        {
            var entity = await _db.Funds.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Fund), id);

            var name = dto.Name.Trim();
            if (await _db.Funds.AnyAsync(x => x.Name.ToLower() == name.ToLower() && x.Id != id, ct))
                throw new ConflictException($"Fund '{name}' already exists.");

            entity.Name = name;
            entity.Description = dto.Description?.Trim() ?? string.Empty;
            entity.IsActive = dto.IsActive;
            await _db.SaveChangesAsync(ct);
            return new PayrollComponentDto { Id = entity.Id, Name = entity.Name, Description = entity.Description, IsActive = entity.IsActive };
        }

        public async Task DeleteFundAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Funds.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(Fund), id);
            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }
    }

    public class OvertimeRuleService : IOvertimeRuleService
    {
        private readonly HRPayrollDbContext _db;

        public OvertimeRuleService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<OvertimeRuleDto>> GetAllAsync(int? gradeId, CancellationToken ct = default)
        {
            var q = _db.OvertimeRules.AsNoTracking().Include(o => o.Grade).AsQueryable();
            if (gradeId.HasValue) q = q.Where(o => o.GradeId == gradeId.Value);

            return await q.OrderBy(o => o.Grade.Name)
                .Select(o => new OvertimeRuleDto
                {
                    Id = o.Id,
                    GradeId = o.GradeId,
                    GradeName = o.Grade.Name,
                    Multiplier = o.Multiplier,
                    MinOTHours = o.MinOTHours,
                    MaxOTHours = o.MaxOTHours
                }).ToListAsync(ct);
        }

        public async Task<OvertimeRuleDto> CreateAsync(SaveOvertimeRuleDto dto, CancellationToken ct = default)
        {
            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);

            if (await _db.OvertimeRules.AnyAsync(o => o.GradeId == dto.GradeId, ct))
                throw new ConflictException($"Overtime rule for grade '{grade.Name}' already exists.");

            var entity = new OvertimeRule
            {
                GradeId = dto.GradeId,
                Multiplier = dto.Multiplier,
                MinOTHours = dto.MinOTHours,
                MaxOTHours = dto.MaxOTHours
            };
            await _db.OvertimeRules.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new OvertimeRuleDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                Multiplier = entity.Multiplier,
                MinOTHours = entity.MinOTHours,
                MaxOTHours = entity.MaxOTHours
            };
        }

        public async Task<OvertimeRuleDto> UpdateAsync(int id, SaveOvertimeRuleDto dto, CancellationToken ct = default)
        {
            var entity = await _db.OvertimeRules.FirstOrDefaultAsync(o => o.Id == id, ct)
                ?? throw new NotFoundException(nameof(OvertimeRule), id);

            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);

            if (await _db.OvertimeRules.AnyAsync(o => o.GradeId == dto.GradeId && o.Id != id, ct))
                throw new ConflictException($"Overtime rule for grade '{grade.Name}' already exists.");

            entity.GradeId = dto.GradeId;
            entity.Multiplier = dto.Multiplier;
            entity.MinOTHours = dto.MinOTHours;
            entity.MaxOTHours = dto.MaxOTHours;
            await _db.SaveChangesAsync(ct);

            return new OvertimeRuleDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                Multiplier = entity.Multiplier,
                MinOTHours = entity.MinOTHours,
                MaxOTHours = entity.MaxOTHours
            };
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.OvertimeRules.FirstOrDefaultAsync(o => o.Id == id, ct)
                ?? throw new NotFoundException(nameof(OvertimeRule), id);
            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }
    }

    public class GradePayrollSetupService : IGradePayrollSetupService
    {
        private readonly HRPayrollDbContext _db;

        public GradePayrollSetupService(HRPayrollDbContext db)
        {
            _db = db;
        }

        // Grade Allowances
        public async Task<List<GradeComponentDto>> GetGradeAllowancesAsync(int? gradeId, CancellationToken ct = default)
        {
            var q = _db.GradeAllowances.AsNoTracking().Include(x => x.Grade).Include(x => x.Allowance).AsQueryable();
            if (gradeId.HasValue) q = q.Where(x => x.GradeId == gradeId.Value);
            return await q.OrderBy(x => x.Grade.Name).ThenBy(x => x.Allowance.Name)
                .Select(x => new GradeComponentDto
                {
                    Id = x.Id,
                    GradeId = x.GradeId,
                    GradeName = x.Grade.Name,
                    ComponentId = x.AllowanceId,
                    ComponentName = x.Allowance.Name,
                    Amount = x.Amount
                }).ToListAsync(ct);
        }

        public async Task<GradeComponentDto> CreateGradeAllowanceAsync(SaveGradeComponentDto dto, CancellationToken ct = default)
        {
            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var item = await _db.Allowances.AsNoTracking().FirstOrDefaultAsync(a => a.Id == dto.ComponentId, ct)
                ?? throw new NotFoundException(nameof(Allowance), dto.ComponentId);

            if (await _db.GradeAllowances.AnyAsync(x => x.GradeId == dto.GradeId && x.AllowanceId == dto.ComponentId, ct))
                throw new ConflictException($"Grade '{grade.Name}' already has allowance '{item.Name}'.");

            var entity = new GradeAllowance { GradeId = dto.GradeId, AllowanceId = dto.ComponentId, Amount = dto.Amount };
            await _db.GradeAllowances.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new GradeComponentDto { Id = entity.Id, GradeId = grade.Id, GradeName = grade.Name, ComponentId = item.Id, ComponentName = item.Name, Amount = entity.Amount };
        }

        public async Task<GradeComponentDto> UpdateGradeAllowanceAsync(int id, SaveGradeComponentDto dto, CancellationToken ct = default)
        {
            var entity = await _db.GradeAllowances.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeAllowance), id);

            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var item = await _db.Allowances.AsNoTracking().FirstOrDefaultAsync(a => a.Id == dto.ComponentId, ct)
                ?? throw new NotFoundException(nameof(Allowance), dto.ComponentId);

            if (await _db.GradeAllowances.AnyAsync(x => x.GradeId == dto.GradeId && x.AllowanceId == dto.ComponentId && x.Id != id, ct))
                throw new ConflictException($"Grade '{grade.Name}' already has allowance '{item.Name}'.");

            entity.GradeId = dto.GradeId;
            entity.AllowanceId = dto.ComponentId;
            entity.Amount = dto.Amount;
            await _db.SaveChangesAsync(ct);

            return new GradeComponentDto { Id = entity.Id, GradeId = grade.Id, GradeName = grade.Name, ComponentId = item.Id, ComponentName = item.Name, Amount = entity.Amount };
        }

        public async Task DeleteGradeAllowanceAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.GradeAllowances.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeAllowance), id);
            _db.GradeAllowances.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }

        // Grade Deductions
        public async Task<List<GradeComponentDto>> GetGradeDeductionsAsync(int? gradeId, CancellationToken ct = default)
        {
            var q = _db.GradeDeductions.AsNoTracking().Include(x => x.Grade).Include(x => x.Deduction).AsQueryable();
            if (gradeId.HasValue) q = q.Where(x => x.GradeId == gradeId.Value);
            return await q.OrderBy(x => x.Grade.Name).ThenBy(x => x.Deduction.Name)
                .Select(x => new GradeComponentDto
                {
                    Id = x.Id,
                    GradeId = x.GradeId,
                    GradeName = x.Grade.Name,
                    ComponentId = x.DeductionId,
                    ComponentName = x.Deduction.Name,
                    Amount = x.Amount
                }).ToListAsync(ct);
        }

        public async Task<GradeComponentDto> CreateGradeDeductionAsync(SaveGradeComponentDto dto, CancellationToken ct = default)
        {
            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var item = await _db.Deductions.AsNoTracking().FirstOrDefaultAsync(d => d.Id == dto.ComponentId, ct)
                ?? throw new NotFoundException(nameof(Deduction), dto.ComponentId);

            if (await _db.GradeDeductions.AnyAsync(x => x.GradeId == dto.GradeId && x.DeductionId == dto.ComponentId, ct))
                throw new ConflictException($"Grade '{grade.Name}' already has deduction '{item.Name}'.");

            var entity = new GradeDeduction { GradeId = dto.GradeId, DeductionId = dto.ComponentId, Amount = dto.Amount };
            await _db.GradeDeductions.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new GradeComponentDto { Id = entity.Id, GradeId = grade.Id, GradeName = grade.Name, ComponentId = item.Id, ComponentName = item.Name, Amount = entity.Amount };
        }

        public async Task<GradeComponentDto> UpdateGradeDeductionAsync(int id, SaveGradeComponentDto dto, CancellationToken ct = default)
        {
            var entity = await _db.GradeDeductions.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeDeduction), id);

            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var item = await _db.Deductions.AsNoTracking().FirstOrDefaultAsync(d => d.Id == dto.ComponentId, ct)
                ?? throw new NotFoundException(nameof(Deduction), dto.ComponentId);

            if (await _db.GradeDeductions.AnyAsync(x => x.GradeId == dto.GradeId && x.DeductionId == dto.ComponentId && x.Id != id, ct))
                throw new ConflictException($"Grade '{grade.Name}' already has deduction '{item.Name}'.");

            entity.GradeId = dto.GradeId;
            entity.DeductionId = dto.ComponentId;
            entity.Amount = dto.Amount;
            await _db.SaveChangesAsync(ct);

            return new GradeComponentDto { Id = entity.Id, GradeId = grade.Id, GradeName = grade.Name, ComponentId = item.Id, ComponentName = item.Name, Amount = entity.Amount };
        }

        public async Task DeleteGradeDeductionAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.GradeDeductions.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeDeduction), id);
            _db.GradeDeductions.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }

        // Grade Funds
        public async Task<List<GradeFundDto>> GetGradeFundsAsync(int? gradeId, CancellationToken ct = default)
        {
            var q = _db.GradeFunds.AsNoTracking().Include(x => x.Grade).Include(x => x.Fund).AsQueryable();
            if (gradeId.HasValue) q = q.Where(x => x.GradeId == gradeId.Value);
            return await q.OrderBy(x => x.Grade.Name).ThenBy(x => x.Fund.Name)
                .Select(x => new GradeFundDto
                {
                    Id = x.Id,
                    GradeId = x.GradeId,
                    GradeName = x.Grade.Name,
                    FundId = x.FundId,
                    FundName = x.Fund.Name,
                    EmployeeSharePercent = x.EmployeeSharePercent,
                    EmployerSharePercent = x.EmployerSharePercent
                }).ToListAsync(ct);
        }

        public async Task<GradeFundDto> CreateGradeFundAsync(SaveGradeFundDto dto, CancellationToken ct = default)
        {
            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var fund = await _db.Funds.AsNoTracking().FirstOrDefaultAsync(f => f.Id == dto.FundId, ct)
                ?? throw new NotFoundException(nameof(Fund), dto.FundId);

            if (await _db.GradeFunds.AnyAsync(x => x.GradeId == dto.GradeId && x.FundId == dto.FundId, ct))
                throw new ConflictException($"Grade '{grade.Name}' already has fund '{fund.Name}'.");

            var entity = new GradeFund
            {
                GradeId = dto.GradeId,
                FundId = dto.FundId,
                EmployeeSharePercent = dto.EmployeeSharePercent,
                EmployerSharePercent = dto.EmployerSharePercent
            };
            await _db.GradeFunds.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return new GradeFundDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                FundId = fund.Id,
                FundName = fund.Name,
                EmployeeSharePercent = entity.EmployeeSharePercent,
                EmployerSharePercent = entity.EmployerSharePercent
            };
        }

        public async Task<GradeFundDto> UpdateGradeFundAsync(int id, SaveGradeFundDto dto, CancellationToken ct = default)
        {
            var entity = await _db.GradeFunds.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeFund), id);

            var grade = await _db.Grades.AsNoTracking().FirstOrDefaultAsync(g => g.Id == dto.GradeId, ct)
                ?? throw new NotFoundException(nameof(Grade), dto.GradeId);
            var fund = await _db.Funds.AsNoTracking().FirstOrDefaultAsync(f => f.Id == dto.FundId, ct)
                ?? throw new NotFoundException(nameof(Fund), dto.FundId);

            if (await _db.GradeFunds.AnyAsync(x => x.GradeId == dto.GradeId && x.FundId == dto.FundId && x.Id != id, ct))
                throw new ConflictException($"Grade '{grade.Name}' already has fund '{fund.Name}'.");

            entity.GradeId = dto.GradeId;
            entity.FundId = dto.FundId;
            entity.EmployeeSharePercent = dto.EmployeeSharePercent;
            entity.EmployerSharePercent = dto.EmployerSharePercent;
            await _db.SaveChangesAsync(ct);

            return new GradeFundDto
            {
                Id = entity.Id,
                GradeId = grade.Id,
                GradeName = grade.Name,
                FundId = fund.Id,
                FundName = fund.Name,
                EmployeeSharePercent = entity.EmployeeSharePercent,
                EmployerSharePercent = entity.EmployerSharePercent
            };
        }

        public async Task DeleteGradeFundAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.GradeFunds.FirstOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new NotFoundException(nameof(GradeFund), id);
            _db.GradeFunds.Remove(entity);
            await _db.SaveChangesAsync(ct);
        }
    }
}
