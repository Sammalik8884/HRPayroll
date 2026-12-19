using Application.Calculators;
using Application.Common;
using Application.DTOs.Attendance;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Services.Attendance
{
    public class AttendanceService : IAttendanceService
    {
        private readonly HRPayrollDbContext _db;
        private readonly ISettingsService _settings;
        private readonly IWorkCalendarService _calendar;
        private readonly BiometricParserFactory _parserFactory;
        private readonly ICurrentUserService _currentUser;

        public AttendanceService(
            HRPayrollDbContext db,
            ISettingsService settings,
            IWorkCalendarService calendar,
            BiometricParserFactory parserFactory,
            ICurrentUserService currentUser)
        {
            _db = db;
            _settings = settings;
            _calendar = calendar;
            _parserFactory = parserFactory;
            _currentUser = currentUser;
        }

        public async Task<PagedResult<AttendanceDto>> GetPagedAsync(AttendanceQuery query, CancellationToken ct = default)
        {
            var q = _db.Attendances
                .AsNoTracking()
                .Include(a => a.Employee).ThenInclude(e => e.Department)
                .Include(a => a.Shift)
                .AsQueryable();

            if (query.EmployeeId.HasValue)
                q = q.Where(a => a.EmployeeId == query.EmployeeId.Value);
            if (query.DepartmentId.HasValue)
                q = q.Where(a => a.Employee.DepartmentId == query.DepartmentId.Value);
            if (query.FromDate.HasValue)
            {
                var from = query.FromDate.Value.Date;
                q = q.Where(a => a.AttendanceDate >= from);
            }
            if (query.ToDate.HasValue)
            {
                var to = query.ToDate.Value.Date;
                q = q.Where(a => a.AttendanceDate <= to);
            }
            if (query.Status.HasValue)
                q = q.Where(a => a.Status == query.Status.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                q = q.Where(a =>
                    a.Employee.EmployeeCode.ToLower().Contains(s)
                    || (a.Employee.FirstName + " " + a.Employee.LastName).ToLower().Contains(s));
            }

            q = query.SortBy?.ToLowerInvariant() switch
            {
                "employee" => query.SortDesc
                    ? q.OrderByDescending(a => a.Employee.FirstName).ThenByDescending(a => a.AttendanceDate)
                    : q.OrderBy(a => a.Employee.FirstName).ThenBy(a => a.AttendanceDate),
                "status" => query.SortDesc
                    ? q.OrderByDescending(a => a.Status).ThenByDescending(a => a.AttendanceDate)
                    : q.OrderBy(a => a.Status).ThenByDescending(a => a.AttendanceDate),
                _ => query.SortDesc
                    ? q.OrderByDescending(a => a.AttendanceDate).ThenByDescending(a => a.Id)
                    : q.OrderByDescending(a => a.AttendanceDate).ThenBy(a => a.Employee.FirstName)
            };

            return await q.Select(a => new AttendanceDto
            {
                Id = a.Id,
                EmployeeId = a.EmployeeId,
                EmployeeCode = a.Employee.EmployeeCode,
                EmployeeName = a.Employee.FirstName + " " + a.Employee.LastName,
                DepartmentName = a.Employee.Department != null ? a.Employee.Department.Name : string.Empty,
                AttendanceDate = a.AttendanceDate,
                TimeIn = a.TimeIn,
                TimeOut = a.TimeOut,
                Status = a.Status,
                WorkHours = a.WorkHours,
                OTHours = a.OTHours,
                LateMinutes = a.LateMinutes,
                ShiftId = a.ShiftId,
                ShiftName = a.Shift != null ? a.Shift.Name : string.Empty,
                IsManualEntry = a.IsManualEntry,
                Remarks = a.Remarks
            }).ToPagedResultAsync(query.Page, query.PageSize, ct);
        }

        public async Task<AttendanceDto> MarkAsync(MarkAttendanceDto dto, CancellationToken ct = default)
        {
            var date = dto.AttendanceDate.Date;
            var emp = await _db.Employees
                .AsNoTracking()
                .FirstOrDefaultAsync(e => e.Id == dto.EmployeeId, ct)
                ?? throw new NotFoundException(nameof(Employee), dto.EmployeeId);

            var resolver = await BuildShiftResolverAsync(new[] { emp.Id }, date, date, ct);
            var shift = ResolveShift(resolver, emp.Id, emp.ShiftId, date, dto.ShiftId);

            var (weekends, holidays) = await _calendar.GetCalendarAsync(date, date, ct);
            var isHoliday = holidays.ContainsKey(date);
            var isWeekOff = weekends.Contains(date.DayOfWeek);

            var existing = await _db.Attendances
                .FirstOrDefaultAsync(a => a.EmployeeId == dto.EmployeeId && a.AttendanceDate == date, ct);

            var computed = AttendanceCalculator.Calculate(
                dto.TimeIn,
                dto.TimeOut,
                ToRule(shift),
                isHoliday,
                isWeekOff);

            var finalStatus = dto.Status ?? computed.Status;

            if (existing is null)
            {
                existing = new Domain.Entities.Attendance
                {
                    EmployeeId = emp.Id,
                    AttendanceDate = date,
                    TimeIn = dto.TimeIn,
                    TimeOut = dto.TimeOut,
                    Status = finalStatus,
                    WorkHours = computed.WorkHours,
                    OTHours = computed.OverTimeHours,
                    LateMinutes = computed.LateMinutes,
                    ShiftId = shift.Id,
                    IsManualEntry = true,
                    Remarks = dto.Remarks?.Trim()
                };
                await _db.Attendances.AddAsync(existing, ct);
            }
            else
            {
                existing.TimeIn = dto.TimeIn;
                existing.TimeOut = dto.TimeOut;
                existing.Status = finalStatus;
                existing.WorkHours = computed.WorkHours;
                existing.OTHours = computed.OverTimeHours;
                existing.LateMinutes = computed.LateMinutes;
                existing.ShiftId = shift.Id;
                existing.IsManualEntry = true;
                existing.Remarks = dto.Remarks?.Trim();
            }

            await _db.SaveChangesAsync(ct);
            return await GetByIdDtoAsync(existing.Id, ct);
        }

        public async Task<BulkAttendanceResultDto> BulkMarkAsync(BulkAttendanceDto dto, CancellationToken ct = default)
        {
            var date = dto.AttendanceDate.Date;
            var empIds = dto.Items.Select(x => x.EmployeeId).Distinct().ToList();

            var employees = await _db.Employees
                .AsNoTracking()
                .Where(e => empIds.Contains(e.Id))
                .ToDictionaryAsync(e => e.Id, ct);

            foreach (var eid in empIds)
            {
                if (!employees.ContainsKey(eid))
                    throw new NotFoundException(nameof(Employee), eid);
            }

            var resolver = await BuildShiftResolverAsync(empIds, date, date, ct);
            var (weekends, holidays) = await _calendar.GetCalendarAsync(date, date, ct);
            var isHoliday = holidays.ContainsKey(date);
            var isWeekOff = weekends.Contains(date.DayOfWeek);

            var existingMap = await _db.Attendances
                .Where(a => empIds.Contains(a.EmployeeId) && a.AttendanceDate == date)
                .ToDictionaryAsync(a => a.EmployeeId, ct);

            int created = 0, updated = 0;
            var newRows = new List<Domain.Entities.Attendance>();

            foreach (var item in dto.Items.GroupBy(i => i.EmployeeId).Select(g => g.Last()))
            {
                var emp = employees[item.EmployeeId];
                var shift = ResolveShift(resolver, emp.Id, emp.ShiftId, date, item.ShiftId);
                var calc = AttendanceCalculator.Calculate(item.TimeIn, item.TimeOut, ToRule(shift), isHoliday, isWeekOff);
                var status = item.Status ?? calc.Status;

                if (existingMap.TryGetValue(emp.Id, out var existing))
                {
                    existing.TimeIn = item.TimeIn;
                    existing.TimeOut = item.TimeOut;
                    existing.Status = status;
                    existing.WorkHours = calc.WorkHours;
                    existing.OTHours = calc.OverTimeHours;
                    existing.LateMinutes = calc.LateMinutes;
                    existing.ShiftId = shift.Id;
                    existing.IsManualEntry = true;
                    existing.Remarks = item.Remarks?.Trim();
                    updated++;
                }
                else
                {
                    newRows.Add(new Domain.Entities.Attendance
                    {
                        EmployeeId = emp.Id,
                        AttendanceDate = date,
                        TimeIn = item.TimeIn,
                        TimeOut = item.TimeOut,
                        Status = status,
                        WorkHours = calc.WorkHours,
                        OTHours = calc.OverTimeHours,
                        LateMinutes = calc.LateMinutes,
                        ShiftId = shift.Id,
                        IsManualEntry = true,
                        Remarks = item.Remarks?.Trim()
                    });
                    created++;
                }
            }

            if (newRows.Count > 0)
                await _db.Attendances.AddRangeAsync(newRows, ct);

            await _db.SaveChangesAsync(ct);

            return new BulkAttendanceResultDto
            {
                ProcessedCount = created + updated,
                CreatedCount = created,
                UpdatedCount = updated
            };
        }

        public async Task<AttendanceDto> UpdateAsync(int id, UpdateAttendanceDto dto, CancellationToken ct = default)
        {
            var att = await _db.Attendances
                .Include(a => a.Employee)
                .FirstOrDefaultAsync(a => a.Id == id, ct)
                ?? throw new NotFoundException(nameof(Domain.Entities.Attendance), id);

            var date = att.AttendanceDate.Date;
            var resolver = await BuildShiftResolverAsync(new[] { att.EmployeeId }, date, date, ct);
            var shift = ResolveShift(resolver, att.EmployeeId, att.Employee.ShiftId, date, dto.ShiftId ?? att.ShiftId);
            var (weekends, holidays) = await _calendar.GetCalendarAsync(date, date, ct);

            var calc = AttendanceCalculator.Calculate(
                dto.TimeIn,
                dto.TimeOut,
                ToRule(shift),
                holidays.ContainsKey(date),
                weekends.Contains(date.DayOfWeek));

            att.TimeIn = dto.TimeIn;
            att.TimeOut = dto.TimeOut;
            att.Status = dto.Status ?? calc.Status;
            att.WorkHours = calc.WorkHours;
            att.OTHours = calc.OverTimeHours;
            att.LateMinutes = calc.LateMinutes;
            att.ShiftId = shift.Id;
            att.IsManualEntry = true;
            att.Remarks = dto.Remarks?.Trim();

            await _db.SaveChangesAsync(ct);
            return await GetByIdDtoAsync(att.Id, ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var att = await _db.Attendances.FirstOrDefaultAsync(a => a.Id == id, ct)
                ?? throw new NotFoundException(nameof(Domain.Entities.Attendance), id);

            _db.Attendances.Remove(att);
            await _db.SaveChangesAsync(ct);
        }

        public async Task<BiometricUploadResultDto> UploadBiometricAsync(IFormFile file, CancellationToken ct = default)
        {
            if (file is null || file.Length == 0)
                throw new ValidationException("Please select a non-empty CSV or Excel file.");
            if (file.Length > 10 * 1024 * 1024)
                throw new ValidationException("Biometric file size cannot exceed 10 MB.");

            var parser = _parserFactory.GetParser(file.FileName);
            await using var stream = file.OpenReadStream();
            var parsed = await parser.ParseAsync(stream, file.FileName, ct);

            var result = new BiometricUploadResultDto
            {
                TotalRows = parsed.Rows.Count + parsed.ParseErrors.Count,
                Errors = new List<BiometricRowErrorDto>(parsed.ParseErrors)
            };

            if (parsed.Rows.Count == 0)
            {
                result.SkippedCount = result.TotalRows;
                return result;
            }

            var codes = parsed.Rows.Select(r => r.EmployeeCode.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            var employees = await _db.Employees
                .AsNoTracking()
                .Where(e => codes.Contains(e.EmployeeCode))
                .ToDictionaryAsync(e => e.EmployeeCode, StringComparer.OrdinalIgnoreCase, ct);

            var validRows = new List<(BiometricPunchRow Row, Employee Emp)>();
            foreach (var r in parsed.Rows)
            {
                if (!employees.TryGetValue(r.EmployeeCode.Trim(), out var emp))
                {
                    result.Errors.Add(new BiometricRowErrorDto
                    {
                        RowNumber = r.RowNumber,
                        EmployeeCode = r.EmployeeCode,
                        Message = $"Employee code '{r.EmployeeCode}' was not found."
                    });
                    continue;
                }
                validRows.Add((r, emp));
            }

            if (validRows.Count == 0)
            {
                result.SkippedCount = result.TotalRows;
                return result;
            }

            var minDate = validRows.Min(v => v.Row.Date.Date);
            var maxDate = validRows.Max(v => v.Row.Date.Date);
            var empIds = validRows.Select(v => v.Emp.Id).Distinct().ToList();

            var resolver = await BuildShiftResolverAsync(empIds, minDate, maxDate, ct);
            var (weekends, holidays) = await _calendar.GetCalendarAsync(minDate, maxDate, ct);

            // Merge multiple punch rows for the same employee on the same day.
            var grouped = validRows
                .GroupBy(v => (v.Emp.Id, Date: v.Row.Date.Date))
                .Select(g =>
                {
                    var ins = g.Where(x => x.Row.TimeIn.HasValue).Select(x => x.Row.TimeIn!.Value).ToList();
                    var outs = g.Where(x => x.Row.TimeOut.HasValue).Select(x => x.Row.TimeOut!.Value).ToList();
                    TimeOnly? timeIn = ins.Count > 0 ? ins.Min() : null;
                    TimeOnly? timeOut = outs.Count > 0 ? outs.Max() : null;
                    return (Emp: g.First().Emp, Date: g.Key.Date, TimeIn: timeIn, TimeOut: timeOut);
                })
                .ToList();

            var existingRows = await _db.Attendances
                .Where(a => empIds.Contains(a.EmployeeId) && a.AttendanceDate >= minDate && a.AttendanceDate <= maxDate)
                .ToListAsync(ct);

            var existingKeySet = existingRows
                .Select(a => (a.EmployeeId, a.AttendanceDate.Date))
                .ToHashSet();

            var existingLookup = existingRows
                .ToDictionary(a => (a.EmployeeId, a.AttendanceDate.Date));

            var toInsert = new List<Domain.Entities.Attendance>();
            foreach (var item in grouped)
            {
                var shift = ResolveShift(resolver, item.Emp.Id, item.Emp.ShiftId, item.Date, null);
                var calc = AttendanceCalculator.Calculate(
                    item.TimeIn,
                    item.TimeOut,
                    ToRule(shift),
                    holidays.ContainsKey(item.Date),
                    weekends.Contains(item.Date.DayOfWeek));

                var key = (item.Emp.Id, item.Date);
                if (existingKeySet.Contains(key))
                {
                    var existing = existingLookup[key];
                    if (!existing.IsManualEntry)
                    {
                        existing.TimeIn = item.TimeIn ?? existing.TimeIn;
                        existing.TimeOut = item.TimeOut ?? existing.TimeOut;
                        var recalc = AttendanceCalculator.Calculate(
                            existing.TimeIn,
                            existing.TimeOut,
                            ToRule(shift),
                            holidays.ContainsKey(item.Date),
                            weekends.Contains(item.Date.DayOfWeek));
                        existing.Status = recalc.Status;
                        existing.WorkHours = recalc.WorkHours;
                        existing.OTHours = recalc.OverTimeHours;
                        existing.LateMinutes = recalc.LateMinutes;
                        existing.ShiftId = shift.Id;
                        result.UpdatedCount++;
                    }
                    else
                    {
                        result.SkippedCount++;
                    }
                }
                else
                {
                    toInsert.Add(new Domain.Entities.Attendance
                    {
                        EmployeeId = item.Emp.Id,
                        AttendanceDate = item.Date,
                        TimeIn = item.TimeIn,
                        TimeOut = item.TimeOut,
                        Status = calc.Status,
                        WorkHours = calc.WorkHours,
                        OTHours = calc.OverTimeHours,
                        LateMinutes = calc.LateMinutes,
                        ShiftId = shift.Id,
                        IsManualEntry = false,
                        Remarks = "Biometric upload"
                    });
                    result.InsertedCount++;
                }
            }

            if (toInsert.Count > 0)
                await _db.Attendances.AddRangeAsync(toInsert, ct);

            await _db.SaveChangesAsync(ct);

            result.ProcessedCount = result.InsertedCount + result.UpdatedCount;
            result.SkippedCount += result.Errors.Count;
            return result;
        }

        public async Task<List<AttendanceCalendarDayDto>> GetEmployeeCalendarAsync(int employeeId, int year, int month, CancellationToken ct = default)
        {
            ValidateYearMonth(year, month);
            var exists = await _db.Employees.AsNoTracking().AnyAsync(e => e.Id == employeeId, ct);
            if (!exists)
                throw new NotFoundException(nameof(Employee), employeeId);

            var start = new DateTime(year, month, 1);
            var end = new DateTime(year, month, DateTime.DaysInMonth(year, month));

            var (weekends, holidays) = await _calendar.GetCalendarAsync(start, end, ct);
            var rows = await _db.Attendances
                .AsNoTracking()
                .Include(a => a.Shift)
                .Where(a => a.EmployeeId == employeeId && a.AttendanceDate >= start && a.AttendanceDate <= end)
                .ToDictionaryAsync(a => a.AttendanceDate.Date, ct);

            var list = new List<AttendanceCalendarDayDto>(end.Day);
            for (var d = start; d <= end; d = d.AddDays(1))
            {
                holidays.TryGetValue(d, out var holidayName);
                rows.TryGetValue(d, out var att);

                list.Add(new AttendanceCalendarDayDto
                {
                    Date = d,
                    DayName = d.DayOfWeek.ToString(),
                    IsWeekend = weekends.Contains(d.DayOfWeek),
                    IsHoliday = holidayName is not null,
                    HolidayName = holidayName,
                    Status = att?.Status,
                    TimeIn = att?.TimeIn,
                    TimeOut = att?.TimeOut,
                    WorkHours = att?.WorkHours,
                    OTHours = att?.OTHours,
                    LateMinutes = att?.LateMinutes ?? 0,
                    ShiftName = att?.Shift?.Name
                });
            }

            return list;
        }

        public async Task<List<AttendanceCalendarDayDto>> GetMyCalendarAsync(int year, int month, CancellationToken ct = default)
        {
            ValidateYearMonth(year, month);
            var empId = await ResolveCallerEmployeeIdAsync(ct);
            if (!empId.HasValue)
                return new List<AttendanceCalendarDayDto>();

            return await GetEmployeeCalendarAsync(empId.Value, year, month, ct);
        }

        public async Task<AttendanceDto> SelfPunchAsync(string? remarks, CancellationToken ct = default)
        {
            var empId = await ResolveCallerEmployeeIdAsync(ct)
                ?? throw new ValidationException("Your user account is not linked to an employee profile.");

            var now = DateTime.Now;
            var today = now.Date;
            var nowTime = new TimeOnly(now.Hour, now.Minute, 0);

            var existing = await _db.Attendances
                .AsNoTracking()
                .FirstOrDefaultAsync(a => a.EmployeeId == empId && a.AttendanceDate == today, ct);

            if (existing is null || !existing.TimeIn.HasValue)
            {
                return await MarkAsync(new MarkAttendanceDto
                {
                    EmployeeId = empId,
                    AttendanceDate = today,
                    TimeIn = nowTime,
                    TimeOut = null,
                    Remarks = string.IsNullOrWhiteSpace(remarks) ? "Self check-in" : remarks.Trim()
                }, ct);
            }

            if (!existing.TimeOut.HasValue)
            {
                var outTime = nowTime <= existing.TimeIn.Value && existing.TimeIn.Value.Hour < 23
                    ? existing.TimeIn.Value.AddMinutes(1)
                    : nowTime;

                return await MarkAsync(new MarkAttendanceDto
                {
                    EmployeeId = empId,
                    AttendanceDate = today,
                    TimeIn = existing.TimeIn,
                    TimeOut = outTime,
                    ShiftId = existing.ShiftId,
                    Remarks = string.IsNullOrWhiteSpace(remarks) ? "Self check-out" : remarks.Trim()
                }, ct);
            }

            throw new ValidationException("You have already completed check-in and check-out for today.");
        }

        private async Task<int?> ResolveCallerEmployeeIdAsync(CancellationToken ct)
        {
            if (!int.TryParse(_currentUser.UserId, out var userId) || userId <= 0)
                throw new UnauthorizedException("User identity is required.");

            return await _db.Employees
                .AsNoTracking()
                .Where(e => e.UserId == userId)
                .Select(e => (int?)e.Id)
                .FirstOrDefaultAsync(ct)
                ?? await _db.Users
                    .AsNoTracking()
                    .Where(u => u.Id == userId)
                    .Select(u => u.EmployeeId)
                    .FirstOrDefaultAsync(ct);
        }

        public async Task<PagedResult<MonthlyAttendanceSummaryDto>> GetMonthlySummaryAsync(
            int year,
            int month,
            int? departmentId,
            PagedQuery query,
            CancellationToken ct = default)
        {
            ValidateYearMonth(year, month);
            var start = new DateTime(year, month, 1);
            var end = new DateTime(year, month, DateTime.DaysInMonth(year, month));

            var empQuery = _db.Employees
                .AsNoTracking()
                .Include(e => e.Department)
                .Where(e => e.IsActive);

            if (departmentId.HasValue)
                empQuery = empQuery.Where(e => e.DepartmentId == departmentId.Value);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var s = query.Search.Trim().ToLower();
                empQuery = empQuery.Where(e =>
                    e.EmployeeCode.ToLower().Contains(s)
                    || (e.FirstName + " " + e.LastName).ToLower().Contains(s));
            }

            empQuery = empQuery.OrderBy(e => e.FirstName).ThenBy(e => e.LastName);

            var pagedEmps = await empQuery
                .Select(e => new
                {
                    e.Id,
                    e.EmployeeCode,
                    FullName = e.FirstName + " " + e.LastName,
                    DepartmentName = e.Department != null ? e.Department.Name : string.Empty
                })
                .ToPagedResultAsync(query.Page, query.PageSize, ct);

            if (pagedEmps.Items.Count == 0)
            {
                return PagedResult<MonthlyAttendanceSummaryDto>.Create(
                    new List<MonthlyAttendanceSummaryDto>(),
                    pagedEmps.TotalCount,
                    pagedEmps.Page,
                    pagedEmps.PageSize);
            }

            var pageIds = pagedEmps.Items.Select(x => x.Id).ToList();
            var rows = await _db.Attendances
                .AsNoTracking()
                .Where(a => pageIds.Contains(a.EmployeeId) && a.AttendanceDate >= start && a.AttendanceDate <= end)
                .Select(a => new
                {
                    a.EmployeeId,
                    a.Status,
                    WorkHours = a.WorkHours ?? 0m,
                    OTHours = a.OTHours ?? 0m,
                    a.LateMinutes
                })
                .ToListAsync(ct);

            var grouped = rows.GroupBy(r => r.EmployeeId).ToDictionary(g => g.Key, g => g.ToList());

            var items = pagedEmps.Items.Select(emp =>
            {
                grouped.TryGetValue(emp.Id, out var empRows);
                empRows ??= new();

                return new MonthlyAttendanceSummaryDto
                {
                    EmployeeId = emp.Id,
                    EmployeeCode = emp.EmployeeCode,
                    EmployeeName = emp.FullName,
                    DepartmentName = emp.DepartmentName,
                    PresentDays = empRows.Count(r => r.Status == AttendanceStatus.Present),
                    AbsentDays = empRows.Count(r => r.Status == AttendanceStatus.Absent),
                    LateDays = empRows.Count(r => r.Status == AttendanceStatus.Late),
                    HalfDays = empRows.Count(r => r.Status == AttendanceStatus.HalfDay),
                    LeaveDays = empRows.Count(r => r.Status == AttendanceStatus.Leave),
                    HolidayDays = empRows.Count(r => r.Status == AttendanceStatus.Holiday),
                    WeekOffDays = empRows.Count(r => r.Status == AttendanceStatus.WeekOff),
                    TotalWorkHours = empRows.Sum(r => r.WorkHours),
                    TotalOTHours = empRows.Sum(r => r.OTHours),
                    TotalLateMinutes = empRows.Sum(r => r.LateMinutes)
                };
            }).ToList();

            return PagedResult<MonthlyAttendanceSummaryDto>.Create(items, pagedEmps.TotalCount, pagedEmps.Page, pagedEmps.PageSize);
        }

        public async Task<DailyAttendanceSummaryDto> GetDailySummaryAsync(DateTime date, int? departmentId, CancellationToken ct = default)
        {
            var d = date.Date;
            var empQuery = _db.Employees.AsNoTracking().Where(e => e.IsActive);
            if (departmentId.HasValue)
                empQuery = empQuery.Where(e => e.DepartmentId == departmentId.Value);

            var activeIds = await empQuery.Select(e => e.Id).ToListAsync(ct);
            var counts = await _db.Attendances
                .AsNoTracking()
                .Where(a => a.AttendanceDate == d && activeIds.Contains(a.EmployeeId))
                .GroupBy(a => a.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Status, x => x.Count, ct);

            int marked = counts.Values.Sum();
            return new DailyAttendanceSummaryDto
            {
                Date = d,
                TotalActiveEmployees = activeIds.Count,
                MarkedCount = marked,
                PresentCount = counts.GetValueOrDefault(AttendanceStatus.Present),
                LateCount = counts.GetValueOrDefault(AttendanceStatus.Late),
                HalfDayCount = counts.GetValueOrDefault(AttendanceStatus.HalfDay),
                LeaveCount = counts.GetValueOrDefault(AttendanceStatus.Leave),
                AbsentCount = counts.GetValueOrDefault(AttendanceStatus.Absent),
                HolidayCount = counts.GetValueOrDefault(AttendanceStatus.Holiday),
                WeekOffCount = counts.GetValueOrDefault(AttendanceStatus.WeekOff),
                UnmarkedCount = Math.Max(0, activeIds.Count - marked)
            };
        }

        public async Task<MarkHolidaysResultDto> MarkHolidaysAsync(MarkHolidaysRequestDto dto, CancellationToken ct = default)
        {
            if (dto.Year < 2000 || dto.Year > 2100)
                throw new ValidationException("Invalid year.");
            if (dto.Month.HasValue && (dto.Month.Value < 1 || dto.Month.Value > 12))
                throw new ValidationException("Month must be between 1 and 12.");

            var start = dto.Month.HasValue
                ? new DateTime(dto.Year, dto.Month.Value, 1)
                : new DateTime(dto.Year, 1, 1);
            var end = dto.Month.HasValue
                ? new DateTime(dto.Year, dto.Month.Value, DateTime.DaysInMonth(dto.Year, dto.Month.Value))
                : new DateTime(dto.Year, 12, 31);

            var (weekends, holidays) = await _calendar.GetCalendarAsync(start, end, ct);
            var targetDates = new Dictionary<DateTime, (AttendanceStatus Status, string Remarks)>();

            for (var d = start; d <= end; d = d.AddDays(1))
            {
                if (holidays.TryGetValue(d, out var holidayName))
                    targetDates[d] = (AttendanceStatus.Holiday, $"Public Holiday: {holidayName}");
                else if (weekends.Contains(d.DayOfWeek))
                    targetDates[d] = (AttendanceStatus.WeekOff, "Scheduled Week Off");
            }

            if (targetDates.Count == 0)
                return new MarkHolidaysResultDto();

            var activeEmployees = await _db.Employees
                .AsNoTracking()
                .Where(e => e.IsActive)
                .Select(e => new { e.Id, e.ShiftId })
                .ToListAsync(ct);

            if (activeEmployees.Count == 0)
                return new MarkHolidaysResultDto { DatesProcessed = targetDates.Count };

            var empIds = activeEmployees.Select(e => e.Id).ToList();
            var resolver = await BuildShiftResolverAsync(empIds, start, end, ct);

            var existingSet = (await _db.Attendances
                .AsNoTracking()
                .Where(a => a.AttendanceDate >= start && a.AttendanceDate <= end && empIds.Contains(a.EmployeeId))
                .Select(a => new { a.EmployeeId, a.AttendanceDate })
                .ToListAsync(ct))
                .Select(x => (x.EmployeeId, x.AttendanceDate.Date))
                .ToHashSet();

            var toInsert = new List<Domain.Entities.Attendance>();
            foreach (var (d, meta) in targetDates)
            {
                foreach (var emp in activeEmployees)
                {
                    if (existingSet.Contains((emp.Id, d))) continue;
                    var shift = ResolveShift(resolver, emp.Id, emp.ShiftId, d, null);
                    toInsert.Add(new Domain.Entities.Attendance
                    {
                        EmployeeId = emp.Id,
                        AttendanceDate = d,
                        Status = meta.Status,
                        WorkHours = 0m,
                        OTHours = 0m,
                        LateMinutes = 0,
                        ShiftId = shift.Id,
                        IsManualEntry = false,
                        Remarks = meta.Remarks
                    });
                }
            }

            if (toInsert.Count > 0)
                await _db.Attendances.AddRangeAsync(toInsert, ct);

            await _db.SaveChangesAsync(ct);
            return new MarkHolidaysResultDto
            {
                DatesProcessed = targetDates.Count,
                RecordsCreated = toInsert.Count,
                RecordsUpdated = 0
            };
        }

        private async Task<AttendanceDto> GetByIdDtoAsync(int id, CancellationToken ct)
        {
            return await _db.Attendances
                .AsNoTracking()
                .Include(a => a.Employee).ThenInclude(e => e.Department)
                .Include(a => a.Shift)
                .Where(a => a.Id == id)
                .Select(a => new AttendanceDto
                {
                    Id = a.Id,
                    EmployeeId = a.EmployeeId,
                    EmployeeCode = a.Employee.EmployeeCode,
                    EmployeeName = a.Employee.FirstName + " " + a.Employee.LastName,
                    DepartmentName = a.Employee.Department != null ? a.Employee.Department.Name : string.Empty,
                    AttendanceDate = a.AttendanceDate,
                    TimeIn = a.TimeIn,
                    TimeOut = a.TimeOut,
                    Status = a.Status,
                    WorkHours = a.WorkHours,
                    OTHours = a.OTHours,
                    LateMinutes = a.LateMinutes,
                    ShiftId = a.ShiftId,
                    ShiftName = a.Shift != null ? a.Shift.Name : string.Empty,
                    IsManualEntry = a.IsManualEntry,
                    Remarks = a.Remarks
                })
                .FirstAsync(ct);
        }

        private sealed class ShiftResolverContext
        {
            public Dictionary<int, Shift> Shifts { get; init; } = new();
            public int? DefaultShiftId { get; init; }
            public Dictionary<int, List<Roster>> RostersByEmployee { get; init; } = new();
            public List<(RamzanSetting Setting, List<RamzanShift> Maps)> RamzanWindows { get; init; } = new();
        }

        private async Task<ShiftResolverContext> BuildShiftResolverAsync(
            IReadOnlyList<int> employeeIds,
            DateTime fromDate,
            DateTime toDate,
            CancellationToken ct)
        {
            var shifts = await _db.Shifts
                .AsNoTracking()
                .ToDictionaryAsync(s => s.Id, ct);

            var defaultShiftRaw = await _settings.GetAsync("Attendance.DefaultShiftId", ct);
            int? defaultShiftId = int.TryParse(defaultShiftRaw, out var parsedId) && shifts.ContainsKey(parsedId)
                ? parsedId
                : shifts.Values.Where(s => s.IsActive).OrderBy(s => s.Id).Select(s => (int?)s.Id).FirstOrDefault()
                  ?? shifts.Values.OrderBy(s => s.Id).Select(s => (int?)s.Id).FirstOrDefault();

            var rosters = await _db.Rosters
                .AsNoTracking()
                .Where(r => r.IsActive
                    && employeeIds.Contains(r.EmployeeId)
                    && r.StartDate <= toDate
                    && r.EndDate >= fromDate)
                .OrderByDescending(r => r.Id)
                .ToListAsync(ct);

            var ramzans = await _db.RamzanSettings
                .AsNoTracking()
                .Where(rs => rs.IsActive && rs.StartDate <= toDate && rs.EndDate >= fromDate)
                .ToListAsync(ct);

            var ramzanIds = ramzans.Select(r => r.Id).ToList();
            var ramzanShifts = ramzanIds.Count == 0
                ? new List<RamzanShift>()
                : await _db.RamzanShifts
                    .AsNoTracking()
                    .Where(m => ramzanIds.Contains(m.RamzanSettingId))
                    .ToListAsync(ct);

            return new ShiftResolverContext
            {
                Shifts = shifts,
                DefaultShiftId = defaultShiftId,
                RostersByEmployee = rosters.GroupBy(r => r.EmployeeId).ToDictionary(g => g.Key, g => g.ToList()),
                RamzanWindows = ramzans
                    .Select(rs => (rs, ramzanShifts.Where(m => m.RamzanSettingId == rs.Id).ToList()))
                    .ToList()
            };
        }

        private static Shift ResolveShift(
            ShiftResolverContext ctx,
            int employeeId,
            int? employeeShiftId,
            DateTime date,
            int? explicitShiftId)
        {
            if (explicitShiftId.HasValue)
            {
                if (!ctx.Shifts.TryGetValue(explicitShiftId.Value, out var explicitShift))
                    throw new NotFoundException(nameof(Shift), explicitShiftId.Value);
                return explicitShift;
            }

            var d = date.Date;
            int? baseShiftId = null;

            if (ctx.RostersByEmployee.TryGetValue(employeeId, out var empRosters))
            {
                var roster = empRosters.FirstOrDefault(r => r.StartDate.Date <= d && r.EndDate.Date >= d);
                if (roster is not null)
                    baseShiftId = roster.ShiftId;
            }

            baseShiftId ??= employeeShiftId ?? ctx.DefaultShiftId;

            foreach (var (rs, maps) in ctx.RamzanWindows)
            {
                if (rs.StartDate.Date <= d && rs.EndDate.Date >= d)
                {
                    var map = (baseShiftId.HasValue ? maps.FirstOrDefault(m => m.OriginalShiftId == baseShiftId.Value) : null)
                              ?? maps.FirstOrDefault(m => m.OriginalShiftId == null);
                    if (map is not null && ctx.Shifts.TryGetValue(map.ShiftId, out var ramzanShift))
                        return ramzanShift;
                }
            }

            if (baseShiftId.HasValue && ctx.Shifts.TryGetValue(baseShiftId.Value, out var shift))
                return shift;

            throw new ValidationException("No active shift is configured for this employee or in System Defaults.");
        }

        private static ShiftRule ToRule(Shift s) =>
            new(s.StartTime, s.EndTime, s.GraceMinutes, s.LateAfterMinutes, s.HalfDayMinutes, s.StandardHours);

        private static void ValidateYearMonth(int year, int month)
        {
            if (year < 2000 || year > 2100)
                throw new ValidationException("Year must be between 2000 and 2100.");
            if (month < 1 || month > 12)
                throw new ValidationException("Month must be between 1 and 12.");
        }
    }
}
