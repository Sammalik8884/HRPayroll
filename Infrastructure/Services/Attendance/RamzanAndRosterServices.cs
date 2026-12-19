using Application.Calculators;
using Application.Common;
using Application.DTOs.Attendance;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Attendance
{
    public class RamzanService : IRamzanService
    {
        private readonly HRPayrollDbContext _db;

        public RamzanService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<List<RamzanSettingDto>> GetAllAsync(CancellationToken ct = default)
        {
            var settings = await _db.RamzanSettings
                .AsNoTracking()
                .OrderByDescending(r => r.Year)
                .ToListAsync(ct);

            var maps = await _db.RamzanShifts
                .AsNoTracking()
                .Include(m => m.Shift)
                .ToListAsync(ct);

            var shiftNames = await _db.Shifts
                .AsNoTracking()
                .ToDictionaryAsync(s => s.Id, s => s.Name, ct);

            return settings.Select(r => new RamzanSettingDto
            {
                Id = r.Id,
                Year = r.Year,
                StartDate = r.StartDate,
                EndDate = r.EndDate,
                IsActive = r.IsActive,
                ShiftMappings = maps
                    .Where(m => m.RamzanSettingId == r.Id)
                    .Select(m => new RamzanShiftMapDto
                    {
                        Id = m.Id,
                        RamzanSettingId = m.RamzanSettingId,
                        OriginalShiftId = m.OriginalShiftId,
                        OriginalShiftName = m.OriginalShiftId.HasValue && shiftNames.TryGetValue(m.OriginalShiftId.Value, out var name)
                            ? name
                            : null,
                        ShiftId = m.ShiftId,
                        ShiftName = m.Shift.Name,
                        StartTime = m.Shift.StartTime,
                        EndTime = m.Shift.EndTime,
                        StandardHours = m.Shift.StandardHours
                    }).ToList()
            }).ToList();
        }

        public async Task<RamzanSettingDto> CreateAsync(SaveRamzanSettingDto dto, CancellationToken ct = default)
        {
            if (await _db.RamzanSettings.AnyAsync(r => r.Year == dto.Year, ct))
                throw new ConflictException($"Ramzan settings for year {dto.Year} already exist.");

            var entity = new RamzanSetting
            {
                Year = dto.Year,
                StartDate = dto.StartDate.Date,
                EndDate = dto.EndDate.Date,
                IsActive = dto.IsActive
            };
            await _db.RamzanSettings.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
            return (await GetAllAsync(ct)).First(r => r.Id == entity.Id);
        }

        public async Task<RamzanSettingDto> UpdateAsync(int id, SaveRamzanSettingDto dto, CancellationToken ct = default)
        {
            var entity = await _db.RamzanSettings.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException(nameof(RamzanSetting), id);

            if (await _db.RamzanSettings.AnyAsync(r => r.Year == dto.Year && r.Id != id, ct))
                throw new ConflictException($"Ramzan settings for year {dto.Year} already exist.");

            entity.Year = dto.Year;
            entity.StartDate = dto.StartDate.Date;
            entity.EndDate = dto.EndDate.Date;
            entity.IsActive = dto.IsActive;

            await _db.SaveChangesAsync(ct);
            return (await GetAllAsync(ct)).First(r => r.Id == entity.Id);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.RamzanSettings.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException(nameof(RamzanSetting), id);

            entity.IsDeleted = true;
            entity.IsActive = false;

            var childMaps = await _db.RamzanShifts.Where(m => m.RamzanSettingId == id).ToListAsync(ct);
            foreach (var m in childMaps)
                m.IsDeleted = true;

            await _db.SaveChangesAsync(ct);
        }

        public async Task<RamzanShiftMapDto> AddShiftMapAsync(int ramzanId, AddRamzanShiftMapDto dto, CancellationToken ct = default)
        {
            if (!await _db.RamzanSettings.AnyAsync(r => r.Id == ramzanId, ct))
                throw new NotFoundException(nameof(RamzanSetting), ramzanId);

            var targetShift = await _db.Shifts.AsNoTracking().FirstOrDefaultAsync(s => s.Id == dto.ShiftId, ct)
                ?? throw new NotFoundException(nameof(Shift), dto.ShiftId);

            string? origName = null;
            if (dto.OriginalShiftId.HasValue)
            {
                var origShift = await _db.Shifts.AsNoTracking().FirstOrDefaultAsync(s => s.Id == dto.OriginalShiftId.Value, ct)
                    ?? throw new NotFoundException(nameof(Shift), dto.OriginalShiftId.Value);
                origName = origShift.Name;
            }

            if (await _db.RamzanShifts.AnyAsync(m =>
                m.RamzanSettingId == ramzanId && m.OriginalShiftId == dto.OriginalShiftId, ct))
            {
                throw new ConflictException("A Ramzan shift mapping for that original shift already exists.");
            }

            var map = new RamzanShift
            {
                RamzanSettingId = ramzanId,
                OriginalShiftId = dto.OriginalShiftId,
                ShiftId = dto.ShiftId
            };
            await _db.RamzanShifts.AddAsync(map, ct);
            await _db.SaveChangesAsync(ct);

            return new RamzanShiftMapDto
            {
                Id = map.Id,
                RamzanSettingId = ramzanId,
                OriginalShiftId = dto.OriginalShiftId,
                OriginalShiftName = origName,
                ShiftId = targetShift.Id,
                ShiftName = targetShift.Name,
                StartTime = targetShift.StartTime,
                EndTime = targetShift.EndTime,
                StandardHours = targetShift.StandardHours
            };
        }

        public async Task RemoveShiftMapAsync(int ramzanId, int mapId, CancellationToken ct = default)
        {
            var map = await _db.RamzanShifts
                .FirstOrDefaultAsync(m => m.Id == mapId && m.RamzanSettingId == ramzanId, ct)
                ?? throw new NotFoundException(nameof(RamzanShift), mapId);

            map.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }
    }

    public class RosterService : IRosterService
    {
        private readonly HRPayrollDbContext _db;

        public RosterService(HRPayrollDbContext db)
        {
            _db = db;
        }

        public async Task<PagedResult<RosterDto>> GetPagedAsync(RosterQuery query, CancellationToken ct = default)
        {
            var q = _db.Rosters
                .AsNoTracking()
                .Include(r => r.Employee).ThenInclude(e => e.Department)
                .Include(r => r.Shift)
                .AsQueryable();

            if (query.EmployeeId.HasValue)
                q = q.Where(r => r.EmployeeId == query.EmployeeId.Value);
            if (query.DepartmentId.HasValue)
                q = q.Where(r => r.Employee.DepartmentId == query.DepartmentId.Value);
            if (query.ShiftId.HasValue)
                q = q.Where(r => r.ShiftId == query.ShiftId.Value);
            if (query.ActiveOnDate.HasValue)
            {
                var d = query.ActiveOnDate.Value.Date;
                q = q.Where(r => r.IsActive && r.StartDate <= d && r.EndDate >= d);
            }

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(r =>
                    r.Employee.EmployeeCode.ToLower().Contains(s)
                    || (r.Employee.FirstName + " " + r.Employee.LastName).ToLower().Contains(s)
                    || r.Shift.Name.ToLower().Contains(s));
            }

            q = q.OrderByDescending(r => r.StartDate).ThenBy(r => r.Employee.FirstName);

            return await q.Select(r => new RosterDto
            {
                Id = r.Id,
                EmployeeId = r.EmployeeId,
                EmployeeCode = r.Employee.EmployeeCode,
                EmployeeName = r.Employee.FirstName + " " + r.Employee.LastName,
                DepartmentName = r.Employee.Department != null ? r.Employee.Department.Name : string.Empty,
                ShiftId = r.ShiftId,
                ShiftName = r.Shift.Name,
                ShiftStartTime = r.Shift.StartTime,
                ShiftEndTime = r.Shift.EndTime,
                StartDate = r.StartDate,
                EndDate = r.EndDate,
                IsActive = r.IsActive
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<RosterDto> AssignAsync(AssignRosterDto dto, CancellationToken ct = default)
        {
            if (!await _db.Employees.AnyAsync(e => e.Id == dto.EmployeeId, ct))
                throw new NotFoundException(nameof(Employee), dto.EmployeeId);
            if (!await _db.Shifts.AnyAsync(s => s.Id == dto.ShiftId, ct))
                throw new NotFoundException(nameof(Shift), dto.ShiftId);

            var start = dto.StartDate.Date;
            var end = dto.EndDate.Date;

            var overlapping = await _db.Rosters
                .Where(r => r.EmployeeId == dto.EmployeeId
                    && r.IsActive
                    && r.StartDate <= end
                    && r.EndDate >= start)
                .ToListAsync(ct);

            foreach (var old in overlapping)
            {
                old.IsActive = false;
                old.IsDeleted = true;
            }

            var entity = new Roster
            {
                EmployeeId = dto.EmployeeId,
                ShiftId = dto.ShiftId,
                StartDate = start,
                EndDate = end,
                IsActive = dto.IsActive
            };
            await _db.Rosters.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);

            return await _db.Rosters
                .AsNoTracking()
                .Include(r => r.Employee).ThenInclude(e => e.Department)
                .Include(r => r.Shift)
                .Where(r => r.Id == entity.Id)
                .Select(r => new RosterDto
                {
                    Id = r.Id,
                    EmployeeId = r.EmployeeId,
                    EmployeeCode = r.Employee.EmployeeCode,
                    EmployeeName = r.Employee.FirstName + " " + r.Employee.LastName,
                    DepartmentName = r.Employee.Department != null ? r.Employee.Department.Name : string.Empty,
                    ShiftId = r.ShiftId,
                    ShiftName = r.Shift.Name,
                    ShiftStartTime = r.Shift.StartTime,
                    ShiftEndTime = r.Shift.EndTime,
                    StartDate = r.StartDate,
                    EndDate = r.EndDate,
                    IsActive = r.IsActive
                })
                .FirstAsync(ct);
        }

        public async Task<GenerateRotationResultDto> GenerateRotationAsync(GenerateRotationDto dto, CancellationToken ct = default)
        {
            var empIds = dto.EmployeeIds.Distinct().ToList();
            var shiftIds = dto.ShiftIds.Distinct().ToList();

            var validEmpCount = await _db.Employees.CountAsync(e => empIds.Contains(e.Id), ct);
            if (validEmpCount != empIds.Count)
                throw new ValidationException("One or more selected employees do not exist.");

            var validShiftCount = await _db.Shifts.CountAsync(s => shiftIds.Contains(s.Id), ct);
            if (validShiftCount != shiftIds.Count)
                throw new ValidationException("One or more selected shifts do not exist.");

            var start = dto.StartDate.Date;
            var end = dto.EndDate.Date;

            var overlapping = await _db.Rosters
                .Where(r => empIds.Contains(r.EmployeeId) && r.IsActive && r.StartDate <= end && r.EndDate >= start)
                .ToListAsync(ct);

            foreach (var old in overlapping)
            {
                old.IsActive = false;
                old.IsDeleted = true;
            }

            var segments = RosterScheduleGenerator.Generate(empIds, dto.ShiftIds, start, end, dto.RotationWeeks);
            var entities = segments.Select(s => new Roster
            {
                EmployeeId = s.EmployeeId,
                ShiftId = s.ShiftId,
                StartDate = s.StartDate,
                EndDate = s.EndDate,
                IsActive = true
            }).ToList();

            await _db.Rosters.AddRangeAsync(entities, ct);
            await _db.SaveChangesAsync(ct);

            return new GenerateRotationResultDto
            {
                EmployeesProcessed = empIds.Count,
                RostersCreated = entities.Count,
                OverlappingRostersReplaced = overlapping.Count
            };
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var entity = await _db.Rosters.FirstOrDefaultAsync(r => r.Id == id, ct)
                ?? throw new NotFoundException(nameof(Roster), id);

            entity.IsActive = false;
            entity.IsDeleted = true;
            await _db.SaveChangesAsync(ct);
        }
    }
}
