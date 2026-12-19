using System.Security.Cryptography;
using System.Text;
using Application.DTOs.Integration;
using Application.DTOs.Payroll;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Infrastructure.Services.Integration
{
    public class IntegrationConnectorService : IIntegrationConnectorService
    {
        private const string FieldAllowanceName = "Field Operations Allowance";
        private const string DefaultDepartment = "Operations & Field Service";

        private readonly HRPayrollDbContext _db;
        private readonly ICurrentUserService _currentUser;
        private readonly IEmployeeCodeGenerator _codes;
        private readonly IPayrollRunService _payroll;
        private readonly IFinanceIntegrationService _finance;
        private readonly IPasswordHasher _hasher;
        private readonly IJwtService _jwt;
        private readonly IPermissionService _permissions;
        private readonly IMemoryCache _cache;

        public IntegrationConnectorService(
            HRPayrollDbContext db,
            ICurrentUserService currentUser,
            IEmployeeCodeGenerator codes,
            IPayrollRunService payroll,
            IFinanceIntegrationService finance,
            IPasswordHasher hasher,
            IJwtService jwt,
            IPermissionService permissions,
            IMemoryCache cache)
        {
            _db = db;
            _currentUser = currentUser;
            _codes = codes;
            _payroll = payroll;
            _finance = finance;
            _hasher = hasher;
            _jwt = jwt;
            _permissions = permissions;
            _cache = cache;
        }

        // ───────────────────────── Provision ─────────────────────────
        public async Task<ProvisionResponseDto> ProvisionAsync(ProvisionRequestDto dto, CancellationToken ct = default)
        {
            var product = (dto.TargetProduct ?? string.Empty).Trim().ToLowerInvariant();
            var tenantKey = (dto.ExternalTenantId ?? string.Empty).Trim();
            if (product.Length == 0 || tenantKey.Length == 0)
                throw new ValidationException("TargetProduct and ExternalTenantId are required.");
            if (string.IsNullOrWhiteSpace(dto.CompanyName))
                throw new ValidationException("CompanyName is required.");

            var existing = await _db.IntegrationConnections.IgnoreQueryFilters()
                .Include(c => c.Company)
                .FirstOrDefaultAsync(c => c.TargetProduct == product && c.ExternalTenantId == tenantKey && !c.IsDeleted, ct);

            if (existing is not null)
            {
                existing.BaseApiUrl = (dto.ErpBaseApiUrl ?? existing.BaseApiUrl).Trim();
                existing.ReturnPortalUrl = (dto.ErpFrontendUrl ?? existing.ReturnPortalUrl).Trim();
                existing.ExternalCompanyName = dto.CompanyName.Trim();
                existing.IsEnabled = true;
                existing.LastConnectedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
                return new ProvisionResponseDto { CompanyId = existing.CompanyId, CompanyName = existing.Company.Name, SharedSecret = existing.SharedSecret, Created = false };
            }

            var company = new Company
            {
                Name = dto.CompanyName.Trim(),
                Address = dto.Address?.Trim(),
                Phone = dto.Phone?.Trim(),
                Email = dto.Email?.Trim(),
                Currency = string.IsNullOrWhiteSpace(dto.Currency) ? "PKR" : dto.Currency.Trim().ToUpperInvariant(),
                ExternalProduct = product,
                ExternalTenantId = tenantKey,
                IsActive = true
            };
            await _db.Companies.AddAsync(company, ct);
            await _db.SaveChangesAsync(ct);

            var secret = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
            await _db.IntegrationConnections.AddAsync(new IntegrationConnection
            {
                CompanyId = company.Id,
                TargetProduct = product,
                ExternalTenantId = tenantKey,
                ExternalCompanyName = company.Name,
                BaseApiUrl = (dto.ErpBaseApiUrl ?? string.Empty).Trim(),
                ReturnPortalUrl = (dto.ErpFrontendUrl ?? string.Empty).Trim(),
                SharedSecret = secret,
                IsEnabled = true,
                AutoPushFinances = true,
                LastConnectedAt = DateTime.UtcNow
            }, ct);

            await EnsureDefaultsAsync(company.Id, ct);
            await _db.SaveChangesAsync(ct);
            return new ProvisionResponseDto { CompanyId = company.Id, CompanyName = company.Name, SharedSecret = secret, Created = true };
        }

        // ───────────────────────── HMAC verification ─────────────────────────
        public async Task<IntegrationConnection> VerifySignatureAsync(string? product, string? companyId, string? timestamp, string? signature, string body, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(product) || string.IsNullOrWhiteSpace(signature) || string.IsNullOrWhiteSpace(timestamp)
                || !int.TryParse(companyId, out var cid) || cid <= 0)
                throw new UnauthorizedException("Missing or invalid integration headers.");

            if (!long.TryParse(timestamp, out var ts) || Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - ts) > 300)
                throw new UnauthorizedException("Integration request expired.");

            var conn = await _db.IntegrationConnections.IgnoreQueryFilters()
                .FirstOrDefaultAsync(c => c.CompanyId == cid && !c.IsDeleted && c.IsEnabled, ct);
            if (conn is null || !string.Equals(conn.TargetProduct, product.Trim(), StringComparison.OrdinalIgnoreCase))
                throw new UnauthorizedException("Unknown integration.");

            var expected = FinanceIntegrationService.Sign(conn.SharedSecret, timestamp, body);
            var a = Encoding.UTF8.GetBytes(expected);
            var b = Encoding.UTF8.GetBytes(signature.Trim().ToLowerInvariant());
            if (a.Length != b.Length || !CryptographicOperations.FixedTimeEquals(a, b))
                throw new UnauthorizedException("Invalid integration signature.");
            return conn;
        }

        // ───────────────────────── Workforce sync ─────────────────────────
        public async Task<WorkforceSyncResultDto> SyncWorkforceAsync(int companyId, WorkforceSyncRequestDto dto, CancellationToken ct = default)
        {
            var result = new WorkforceSyncResultDto();
            var (deptDefault, designationDefault, gradeId, statusId) = await EnsureDefaultsAsync(companyId, ct);
            await _db.SaveChangesAsync(ct);

            var depts = await _db.Departments.IgnoreQueryFilters().Where(d => d.CompanyId == companyId && !d.IsDeleted).ToListAsync(ct);
            int GetOrCreateDept(string? name)
            {
                var n = string.IsNullOrWhiteSpace(name) ? DefaultDepartment : name.Trim();
                var found = depts.FirstOrDefault(d => string.Equals(d.Name, n, StringComparison.OrdinalIgnoreCase));
                if (found != null) return found.Id;
                var created = new Department { Name = n, CompanyId = companyId };
                _db.Departments.Add(created);
                depts.Add(created);
                result.DepartmentsCreated++;
                return 0; // resolved after save
            }

            foreach (var o in dto.Offices) GetOrCreateDept(o.Name);
            foreach (var e in dto.Employees) GetOrCreateDept(e.Office);
            await _db.SaveChangesAsync(ct);

            int DeptId(string? name)
            {
                var n = string.IsNullOrWhiteSpace(name) ? DefaultDepartment : name.Trim();
                return depts.First(d => string.Equals(d.Name, n, StringComparison.OrdinalIgnoreCase)).Id;
            }

            var designations = await _db.Designations.IgnoreQueryFilters()
                .Where(d => !d.IsDeleted && (d.CompanyId == companyId || d.CompanyId == null)).ToListAsync(ct);

            var existing = await _db.Employees.IgnoreQueryFilters()
                .Where(e => e.CompanyId == companyId && !e.IsDeleted).ToListAsync(ct);

            foreach (var src in dto.Employees)
            {
                if (string.IsNullOrWhiteSpace(src.ExternalKey) || string.IsNullOrWhiteSpace(src.FullName)) continue;
                var cnic = NormalizeCnic(src.Cnic);
                var email = src.Email?.Trim();

                var emp = existing.FirstOrDefault(e => e.ExternalEmployeeKey == src.ExternalKey)
                    ?? (cnic != null ? existing.FirstOrDefault(e => e.CNIC == cnic) : null)
                    ?? (!string.IsNullOrWhiteSpace(src.EmployeeCode) ? existing.FirstOrDefault(e => e.ExternalEmployeeKey == null && string.Equals(e.EmployeeCode, src.EmployeeCode.Trim(), StringComparison.OrdinalIgnoreCase)) : null)
                    ?? (!string.IsNullOrWhiteSpace(email) ? existing.FirstOrDefault(e => string.Equals(e.PersonalEmail, email, StringComparison.OrdinalIgnoreCase)) : null);

                var (first, last) = SplitName(src.FullName);
                int designationId = designationDefault;
                if (!string.IsNullOrWhiteSpace(src.Designation))
                {
                    var dn = src.Designation.Trim();
                    var d = designations.FirstOrDefault(x => string.Equals(x.Name, dn, StringComparison.OrdinalIgnoreCase));
                    if (d == null)
                    {
                        d = new Designation { Name = dn, Description = dn, CompanyId = companyId, IsActive = true };
                        _db.Designations.Add(d);
                        await _db.SaveChangesAsync(ct);
                        designations.Add(d);
                    }
                    designationId = d.Id;
                }

                if (emp == null)
                {
                    var finalCnic = cnic ?? SyntheticCnic(companyId, src.ExternalKey);
                    while (existing.Any(e => e.CNIC == finalCnic)) finalCnic = SyntheticCnic(companyId, src.ExternalKey + "x" + finalCnic);
                    emp = new Employee
                    {
                        FirstName = first, LastName = last, FatherName = "N/A", DateOfBirth = new DateTime(1990, 1, 1), Gender = GenderEnum.Male,
                        CNIC = finalCnic, PersonalEmail = email, PersonalPhone = src.Phone?.Trim(),
                        EmployeeCode = await _codes.GenerateAsync(ct),
                        JoiningDate = (src.JoiningDate ?? DateTime.UtcNow.Date.AddYears(-1)).Date,
                        DepartmentId = DeptId(src.Office), DesignationId = designationId, GradeId = gradeId, EmployeeStatusId = statusId,
                        BasicSalary = Math.Round(src.BasicSalary, 2), BankName = src.BankName?.Trim(), BankAccountNumber = src.BankAccountNumber?.Trim(),
                        IsActive = src.IsActive, CompanyId = companyId, ExternalEmployeeKey = src.ExternalKey
                    };
                    await _db.Employees.AddAsync(emp, ct);
                    await _db.SaveChangesAsync(ct);
                    existing.Add(emp);
                    result.EmployeesCreated++;
                }
                else
                {
                    emp.ExternalEmployeeKey = src.ExternalKey;
                    emp.FirstName = first; emp.LastName = last;
                    if (!string.IsNullOrWhiteSpace(email)) emp.PersonalEmail = email;
                    if (!string.IsNullOrWhiteSpace(src.Phone)) emp.PersonalPhone = src.Phone.Trim();
                    if (src.BasicSalary > 0) emp.BasicSalary = Math.Round(src.BasicSalary, 2);
                    emp.DepartmentId = DeptId(src.Office);
                    if (!string.IsNullOrWhiteSpace(src.Designation)) emp.DesignationId = designationId;
                    if (!string.IsNullOrWhiteSpace(src.BankName)) emp.BankName = src.BankName.Trim();
                    if (!string.IsNullOrWhiteSpace(src.BankAccountNumber)) emp.BankAccountNumber = src.BankAccountNumber.Trim();
                    emp.IsActive = src.IsActive;
                    await _db.SaveChangesAsync(ct);
                    result.EmployeesUpdated++;
                }
            }

            var roster = await _db.Employees.IgnoreQueryFilters().AsNoTracking()
                .Include(e => e.Department).Include(e => e.Designation)
                .Where(e => e.CompanyId == companyId && !e.IsDeleted).OrderBy(e => e.Id).ToListAsync(ct);
            result.TotalEmployees = roster.Count;
            result.Employees = roster.Select(e => new WorkforceSyncEmployeeResultDto
            {
                ExternalKey = e.ExternalEmployeeKey, HrmEmployeeId = e.Id, EmployeeCode = e.EmployeeCode,
                FullName = $"{e.FirstName} {e.LastName}".Trim(), Email = e.PersonalEmail, Department = e.Department?.Name,
                Designation = e.Designation?.Name, BasicSalary = e.BasicSalary, IsActive = e.IsActive
            }).ToList();
            return result;
        }

        // ───────────────────────── Field inputs ─────────────────────────
        public async Task<int> ApplyFieldInputsAsync(int companyId, FieldInputsRequestDto dto, CancellationToken ct = default)
        {
            if (dto.Year < 2000 || dto.Year > 2100 || dto.Month < 1 || dto.Month > 12)
                throw new ValidationException("Invalid year/month.");

            var allowance = await _db.Allowances.IgnoreQueryFilters().FirstOrDefaultAsync(a => a.Name == FieldAllowanceName && !a.IsDeleted, ct);
            if (allowance == null)
            {
                allowance = new Allowance { Name = FieldAllowanceName, Description = "Overtime and performance pay pushed from the connected field-service product", IsActive = true };
                await _db.Allowances.AddAsync(allowance, ct);
                await _db.SaveChangesAsync(ct);
            }

            var month = new DateTime(dto.Year, dto.Month, 1);
            var emps = await _db.Employees.IgnoreQueryFilters()
                .Where(e => e.CompanyId == companyId && !e.IsDeleted && e.ExternalEmployeeKey != null).ToListAsync(ct);
            var byKey = emps.ToDictionary(e => e.ExternalEmployeeKey!, e => e.Id);
            var empIds = emps.Select(e => e.Id).ToList();
            var existingRows = await _db.MonthAllowances
                .Where(m => m.AllowanceId == allowance.Id && m.Month == month && empIds.Contains(m.EmployeeId)).ToListAsync(ct);

            var applied = 0;
            foreach (var item in dto.Items)
            {
                if (!byKey.TryGetValue(item.ExternalKey, out var empId)) continue;
                var amount = Math.Round(Math.Max(0m, item.FieldAllowanceAmount), 2);
                var row = existingRows.FirstOrDefault(r => r.EmployeeId == empId);
                if (row != null) row.Amount = amount;
                else await _db.MonthAllowances.AddAsync(new MonthAllowance { AllowanceId = allowance.Id, EmployeeId = empId, Month = month, Amount = amount }, ct);
                applied++;
            }
            await _db.SaveChangesAsync(ct);
            return applied;
        }

        // ───────────────────────── SSO ─────────────────────────
        public async Task<object> CreateSsoTicketAsync(int companyId, SsoExchangeRequestDto dto, CancellationToken ct = default)
        {
            var email = (dto.Email ?? string.Empty).Trim();
            if (email.Length == 0) throw new ValidationException("Email is required.");

            var roleName = MapRole(dto.ErpRole);
            var role = await _db.Roles.IgnoreQueryFilters().FirstOrDefaultAsync(r => r.Name == roleName && r.IsActive && !r.IsDeleted, ct)
                ?? throw new NotFoundException("Role", roleName);

            var user = await _db.Users.IgnoreQueryFilters().Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.Email == email && !u.IsDeleted, ct);
            if (user != null && user.CompanyId != companyId)
                throw new ConflictException("This email already belongs to a different HRM workspace.");

            if (user == null)
            {
                user = new User
                {
                    FullName = string.IsNullOrWhiteSpace(dto.FullName) ? email : dto.FullName.Trim(),
                    Email = email,
                    PasswordHash = _hasher.Hash(Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))),
                    IsActive = true,
                    CompanyId = companyId
                };
                await _db.Users.AddAsync(user, ct);
                await _db.SaveChangesAsync(ct);
            }
            else if (!user.IsActive)
            {
                throw new UnauthorizedException("Account is suspended");
            }

            if (!user.UserRoles.Any(ur => ur.RoleId == role.Id))
            {
                await _db.UserRoles.AddAsync(new UserRole { UserId = user.Id, RoleId = role.Id }, ct);
                await _db.SaveChangesAsync(ct);
            }

            var ticket = Convert.ToHexString(RandomNumberGenerator.GetBytes(24)).ToLowerInvariant();
            var expires = DateTime.UtcNow.AddSeconds(60);

            var pruneCutoff = DateTime.UtcNow.AddHours(-1);
            var stale = await _db.IntegrationSsoTickets.Where(t => t.ExpiresAt < pruneCutoff).ToListAsync(ct);
            if (stale.Count > 0) _db.IntegrationSsoTickets.RemoveRange(stale);

            await _db.IntegrationSsoTickets.AddAsync(new IntegrationSsoTicket
            {
                TicketHash = HashTicket(ticket),
                UserId = user.Id,
                CompanyId = companyId,
                ExpiresAt = expires,
                CreatedAt = DateTime.UtcNow
            }, ct);
            await _db.SaveChangesAsync(ct);
            return new { ticket, expiresAt = expires };
        }

        public async Task<object> RedeemSsoTicketAsync(string ticket, CancellationToken ct = default)
        {
            var raw = (ticket ?? string.Empty).Trim();
            if (raw.Length == 0)
                throw new UnauthorizedException("SSO ticket is invalid or expired.");

            var hash = HashTicket(raw);
            var now = DateTime.UtcNow;
            var row = await _db.IntegrationSsoTickets.FirstOrDefaultAsync(t => t.TicketHash == hash, ct);
            if (row is null || row.ConsumedAt.HasValue || row.ExpiresAt <= now)
                throw new UnauthorizedException("SSO ticket is invalid or expired.");

            if (_db.Database.IsRelational())
            {
                var claimed = await _db.IntegrationSsoTickets
                    .Where(t => t.Id == row.Id && t.ConsumedAt == null && t.ExpiresAt > now)
                    .ExecuteUpdateAsync(s => s.SetProperty(t => t.ConsumedAt, now), ct);
                if (claimed != 1)
                    throw new UnauthorizedException("SSO ticket is invalid or expired.");
            }
            else
            {
                row.ConsumedAt = now;
                await _db.SaveChangesAsync(ct);
            }

            var userId = row.UserId;

            var user = await _db.Users.IgnoreQueryFilters()
                .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted && u.IsActive, ct)
                ?? throw new UnauthorizedException("SSO user not found.");

            var access = _jwt.GenerateAccessToken(user);
            var refresh = _jwt.GenerateRefreshToken();
            user.RefreshToken = _hasher.Hash(refresh);
            user.RefreshTokenExpiry = DateTime.UtcNow.AddDays(7);
            await _db.SaveChangesAsync(ct);

            var company = user.CompanyId.HasValue
                ? await _db.Companies.IgnoreQueryFilters().AsNoTracking().FirstOrDefaultAsync(c => c.Id == user.CompanyId.Value, ct)
                : null;
            var conn = user.CompanyId.HasValue
                ? await _db.IntegrationConnections.IgnoreQueryFilters().AsNoTracking().FirstOrDefaultAsync(c => c.CompanyId == user.CompanyId.Value && !c.IsDeleted, ct)
                : null;
            var roles = await _permissions.GetRolesAsync(user.Id, ct);
            var perms = (await _permissions.GetPermissionsAsync(user.Id, ct)).OrderBy(p => p).ToList();

            return new
            {
                accessToken = access,
                refreshToken = refresh,
                expiresAt = DateTime.UtcNow.AddMinutes(15),
                userId = user.Id,
                fullName = user.FullName,
                email = user.Email,
                companyId = user.CompanyId,
                companyName = company?.Name,
                returnPortalUrl = conn?.ReturnPortalUrl,
                connectedProduct = conn?.TargetProduct,
                roles,
                permissions = perms
            };
        }

        // ───────────────────────── Showcase workflow ─────────────────────────
        public async Task<ShowcaseResultDto> ExecuteShowcaseAsync(int companyId, ShowcaseRequestDto dto, CancellationToken ct = default)
        {
            var prev = DateTime.UtcNow.AddMonths(-1);
            var year = dto.Year ?? prev.Year;
            var month = dto.Month ?? prev.Month;
            if (year < 2000 || year > 2100 || month < 1 || month > 12) throw new ValidationException("Invalid year/month.");

            var result = new ShowcaseResultDto { Year = year, Month = month };
            var monthStart = new DateTime(year, month, 1);
            var monthEnd = new DateTime(year, month, DateTime.DaysInMonth(year, month));

            var employees = await _db.Employees.IgnoreQueryFilters()
                .Where(e => e.CompanyId == companyId && !e.IsDeleted && e.IsActive && e.JoiningDate <= monthEnd).OrderBy(e => e.Id).ToListAsync(ct);
            if (employees.Count == 0) throw new ValidationException("No active employees in this company yet. Sync the workforce first.");
            result.EmployeeCount = employees.Count;
            result.Steps.Add($"Found {employees.Count} active employee(s) in the isolated HRM company.");

            // 1. Attendance
            var shift = await _db.Shifts.IgnoreQueryFilters().FirstOrDefaultAsync(s => s.IsActive && !s.IsDeleted, ct);
            if (shift == null)
            {
                shift = new Shift { Name = "General Shift", StartTime = new TimeOnly(9, 0), EndTime = new TimeOnly(18, 0), GraceMinutes = 15, LateAfterMinutes = 15, HalfDayMinutes = 240, StandardHours = 8, IsActive = true };
                await _db.Shifts.AddAsync(shift, ct);
                await _db.SaveChangesAsync(ct);
            }

            var empIds = employees.Select(e => e.Id).ToList();
            var withAttendance = (await _db.Attendances.IgnoreQueryFilters().AsNoTracking()
                .Where(a => empIds.Contains(a.EmployeeId) && a.AttendanceDate >= monthStart && a.AttendanceDate <= monthEnd)
                .Select(a => a.EmployeeId).Distinct().ToListAsync(ct)).ToHashSet();
            foreach (var emp in employees.Where(e => !withAttendance.Contains(e.Id)))
            {
                for (var day = monthStart; day <= monthEnd; day = day.AddDays(1))
                {
                    if (day.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday) continue;
                    if (day < emp.JoiningDate.Date) continue;
                    await _db.Attendances.AddAsync(new Domain.Entities.Attendance
                    {
                        EmployeeId = emp.Id, AttendanceDate = day, Status = AttendanceStatus.Present, ShiftId = shift.Id,
                        TimeIn = new TimeOnly(9, 0), TimeOut = new TimeOnly(18, 0), WorkHours = 8m, OTHours = 0m, IsManualEntry = true,
                        Remarks = "Auto-generated by enterprise workflow"
                    }, ct);
                    result.AttendanceRowsCreated++;
                }
            }
            await _db.SaveChangesAsync(ct);
            result.Steps.Add(result.AttendanceRowsCreated > 0
                ? $"Marked {result.AttendanceRowsCreated} attendance day(s) for {year}-{month:00}."
                : $"Attendance for {year}-{month:00} already present.");

            // 2. Salary advance (approved, recovered in this run)
            if (dto.CreateSalaryAdvance)
            {
                var candidate = employees.FirstOrDefault(e => e.BasicSalary > 0);
                if (candidate != null)
                {
                    var open = await _db.Advances.IgnoreQueryFilters().AnyAsync(a => a.EmployeeId == candidate.Id && !a.IsDeleted
                        && (a.Status == AdvanceStatus.Pending || (a.Status == AdvanceStatus.Approved && !a.IsRecovered)), ct);
                    if (!open)
                    {
                        var amount = Math.Max(1000m, Math.Round(candidate.BasicSalary * 0.10m / 100m, 0) * 100m);
                        var adv = new Advance
                        {
                            EmployeeId = candidate.Id, Amount = amount, RequestDate = DateTime.UtcNow, Status = AdvanceStatus.Approved,
                            RecoveryMonth = monthStart, ApprovedById = 0, IsRecovered = false, Reason = "Salary advance (enterprise workflow)"
                        };
                        await _db.Advances.AddAsync(adv, ct);
                        await _db.SaveChangesAsync(ct);
                        await _finance.PublishAdvanceApprovedAsync(adv.Id, ct);
                        result.Steps.Add($"Approved a salary advance of {amount:N0} for {candidate.FirstName} {candidate.LastName} and posted it to finance.");
                    }
                    else result.Steps.Add("A salary advance is already open; skipped creating another.");
                }
            }

            // 3. Payroll
            var run = await _db.PayrollRuns.IgnoreQueryFilters()
                .FirstOrDefaultAsync(r => r.CompanyId == companyId && !r.IsDeleted && r.Year == year && r.Month == month, ct);
            if (run is { Status: PayrollRunStatus.Final })
            {
                result.PayrollAlreadyFinalized = true;
                result.PayrollRunId = run.Id;
                result.Steps.Add($"Payroll {year}-{month:00} was already finalized (run #{run.Id}).");
            }
            else
            {
                using var scope = _currentUser.BeginCompanyScope(companyId, "enterprise-workflow");
                var runId = run?.Id ?? (await _payroll.CreateProvisionalAsync(new CreatePayrollRunDto { Year = year, Month = month, Notes = "Enterprise workflow" }, ct)).Id;
                await _payroll.FinalizeAsync(runId, ct);
                result.PayrollRunId = runId;
                result.Steps.Add($"Ran and finalized the 13-step statutory payroll for {year}-{month:00} (run #{runId}).");
            }

            var events = await _db.FinanceSyncEvents.IgnoreQueryFilters().AsNoTracking()
                .Where(e => e.CompanyId == companyId && !e.IsDeleted).OrderByDescending(e => e.Id).Take(10).ToListAsync(ct);
            result.Events = events.Select(FinanceIntegrationService.MapEvent).ToList();
            result.Steps.Add($"{result.Events.Count} financial event(s) available for the connected ERP.");
            return result;
        }

        // ───────────────────────── Helpers ─────────────────────────
        private async Task<(int Department, int Designation, int Grade, int Status)> EnsureDefaultsAsync(int companyId, CancellationToken ct)
        {
            var dept = await _db.Departments.IgnoreQueryFilters().FirstOrDefaultAsync(d => d.CompanyId == companyId && d.Name == DefaultDepartment && !d.IsDeleted, ct);
            if (dept == null) { dept = new Department { Name = DefaultDepartment, CompanyId = companyId }; await _db.Departments.AddAsync(dept, ct); }

            var des = await _db.Designations.IgnoreQueryFilters().FirstOrDefaultAsync(d => d.Name == "Field Technician" && d.CompanyId == companyId && !d.IsDeleted, ct);
            if (des == null) { des = new Designation { Name = "Field Technician", Description = "Field service technician", CompanyId = companyId, IsActive = true }; await _db.Designations.AddAsync(des, ct); }

            var grade = await _db.Grades.IgnoreQueryFilters().FirstOrDefaultAsync(g => g.Name == "G-1" && g.CompanyId == companyId && !g.IsDeleted, ct);
            if (grade == null) { grade = new Grade { Name = "G-1", Code = "G1", Description = "Default grade", CompanyId = companyId, IsActive = true }; await _db.Grades.AddAsync(grade, ct); }

            var status = await _db.EmployeeStatuses.IgnoreQueryFilters().FirstOrDefaultAsync(s => s.Name == "Permanent" && !s.IsDeleted, ct);
            if (status == null) { status = new EmployeeStatus { Name = "Permanent", IsActive = true }; await _db.EmployeeStatuses.AddAsync(status, ct); }

            if (!await _db.Shifts.IgnoreQueryFilters().AnyAsync(s => !s.IsDeleted, ct))
                await _db.Shifts.AddAsync(new Shift { Name = "General Shift", StartTime = new TimeOnly(9, 0), EndTime = new TimeOnly(18, 0), GraceMinutes = 15, LateAfterMinutes = 15, HalfDayMinutes = 240, StandardHours = 8, IsActive = true }, ct);

            await _db.SaveChangesAsync(ct);
            return (dept.Id, des.Id, grade.Id, status.Id);
        }

        private static string MapRole(string? erpRole) => (erpRole ?? string.Empty).Trim().ToLowerInvariant() switch
        {
            "ceo" or "project director" or "admin" or "manager" or "superadmin" => "Admin",
            "accounts head" or "accounts assistant" => "Payroll Officer",
            _ => "HR Manager"
        };

        public static string HashTicket(string raw)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(raw.Trim()));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        private static (string First, string Last) SplitName(string full)
        {
            var parts = full.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            return parts.Length == 1 ? (parts[0], "-") : (parts[0], parts[1]);
        }

        private static string? NormalizeCnic(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            var digits = new string(raw.Where(char.IsDigit).ToArray());
            return digits.Length == 13 ? digits : null;
        }

        private static string SyntheticCnic(int companyId, string seed)
        {
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes($"{companyId}:{seed}"));
            var num = BitConverter.ToUInt64(hash, 0) % 1_000_000_000_000UL;
            return "9" + num.ToString("D12");
        }
    }
}
