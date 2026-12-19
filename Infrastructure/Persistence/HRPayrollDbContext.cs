using Domain.Common;
using Domain.Entities;
using Domain.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Text.Json;


namespace Infrastructure.Persistence
{
    public class HRPayrollDbContext : DbContext
    {
        private readonly ICurrentUserService _currentuser;
        public HRPayrollDbContext(ICurrentUserService currentuser, DbContextOptions<HRPayrollDbContext> options) : base(options)
        {
            _currentuser = currentuser;
        }
        public DbSet<Company> Companies => Set<Company>();
        public DbSet<Department> Departments => Set<Department>();
        public DbSet<Employee> Employees => Set<Employee>();
        public DbSet<Grade> Grades => Set<Grade>();
        public DbSet<Designation> Designations => Set<Designation>();
        public DbSet<Advance> Advances => Set<Advance>();
        public DbSet<Allowance> Allowances => Set<Allowance>();
        public DbSet<Attendance> Attendances => Set<Attendance>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
        public DbSet<Deduction> Deductions => Set<Deduction>();
        public DbSet<DepartmentLocation> DepartmentLocations => Set<DepartmentLocation>();
        public DbSet<EmployeeAllowance> EmployeeAllowances => Set<EmployeeAllowance>();
        public DbSet<EmployeeDeduction> EmployeeDeductions => Set<EmployeeDeduction>();
        public DbSet<EmployeeFund> EmployeeFunds => Set<EmployeeFund>();
        public DbSet<EmployeeLeave> EmployeeLeaves => Set<EmployeeLeave>();
        public DbSet<EmployeeStatus> EmployeeStatuses => Set<EmployeeStatus>();
        public DbSet<FiscalCalendar> FiscalCalendars => Set<FiscalCalendar>();
        public DbSet<Fund> Funds => Set<Fund>();
        public DbSet<GeoLocation> GeoLocations => Set<GeoLocation>();
        public DbSet<GradeAllowance> GradeAllowances => Set<GradeAllowance>();
        public DbSet<GradeDeduction> GradeDeductions => Set<GradeDeduction>();
        public DbSet<GradeFund> GradeFunds => Set<GradeFund>();
        public DbSet<GradeLeave> GradeLeaves => Set<GradeLeave>();
        public DbSet<LeaveEncash> LeaveEncashes => Set<LeaveEncash>();
        public DbSet<LeaveForward> LeaveForwards => Set<LeaveForward>();
        public DbSet<LeaveType> LeaveTypes => Set<LeaveType>();
        public DbSet<Loan> Loans => Set<Loan>();
        public DbSet<LoanInstallment> LoanInstallments => Set<LoanInstallment>();
        public DbSet<Location> Locations => Set<Location>();
        public DbSet<MonthAllowance> MonthAllowances => Set<MonthAllowance>();
        public DbSet<MonthDeduction> MonthDeductions => Set<MonthDeduction>();
        public DbSet<MonthFund> MonthFunds => Set<MonthFund>();
        public DbSet<OvertimeRule> OvertimeRules => Set<OvertimeRule>();
        public DbSet<PayrollDetail> PayrollDetails => Set<PayrollDetail>();
        public DbSet<PayrollRun> PayrollRuns => Set<PayrollRun>();
        public DbSet<PublicHoliday> PublicHolidays => Set<PublicHoliday>();
        public DbSet<RamzanSetting> RamzanSettings => Set<RamzanSetting>();
        public DbSet<RamzanShift> RamzanShifts => Set<RamzanShift>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
        public DbSet<Roster> Rosters => Set<Roster>();
        public DbSet<SalaryIncrement> SalaryIncrements => Set<SalaryIncrement>();
        public DbSet<Section> Sections => Set<Section>();
        public DbSet<Settlement> Settlements => Set<Settlement>();
        public DbSet<Shift> Shifts => Set<Shift>();
        public DbSet<SystemDefault> SystemDefaults => Set<SystemDefault>();
        public DbSet<User> Users => Set<User>();
        public DbSet<UserRole> UserRoles => Set<UserRole>();
        public DbSet<AdvanceRule> AdvanceRules => Set<AdvanceRule>();
        public DbSet<GradeAdvance> GradeAdvances => Set<GradeAdvance>();
        public DbSet<EmployeeDocument> EmployeeDocuments => Set<EmployeeDocument>();
        public DbSet<EmployeeReference> EmployeeReferences => Set<EmployeeReference>();
        public DbSet<HierarchyPrivilege> HierarchyPrivileges => Set<HierarchyPrivilege>();
        public DbSet<Notification> Notifications => Set<Notification>();
        public DbSet<IntegrationConnection> IntegrationConnections => Set<IntegrationConnection>();
        public DbSet<FinanceSyncEvent> FinanceSyncEvents => Set<FinanceSyncEvent>();
        public DbSet<IntegrationSsoTicket> IntegrationSsoTickets => Set<IntegrationSsoTicket>();

        /// <summary>Company the current caller is locked to; null = standalone/unscoped (sees everything, as before). Evaluated per query.</summary>
        internal int? CurrentCompanyId => _currentuser?.CompanyId;

        private static readonly HashSet<string> _sensitiveProps = new(StringComparer.OrdinalIgnoreCase)
        {
            "PasswordHash",
            "RefreshToken",
            "PasswordResetTokenHash", "TicketHash"
        };

        private static readonly HashSet<string> _ignoredChangeProps = new(StringComparer.OrdinalIgnoreCase)
        {
            "UpdatedAt",
            "UpdatedBy",
            "RefreshToken",
            "RefreshTokenExpiry",
            "PasswordResetTokenHash", "TicketHash",
            "PasswordResetTokenExpiry"
        };

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.HasSequence<int>("EmployeeCodeSeq").StartsAt(1);

            modelBuilder.ApplyConfigurationsFromAssembly(
                typeof(HRPayrollDbContext).Assembly);

            // ── Company isolation (applied after the per-entity soft-delete filters; replaces them) ──
            // CurrentCompanyId == null  -> standalone / unscoped caller: behaves exactly like before.
            modelBuilder.Entity<Company>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.Id == CurrentCompanyId));
            modelBuilder.Entity<Department>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<Employee>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<PayrollRun>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<IntegrationConnection>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<FinanceSyncEvent>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<Designation>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == null || e.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<Grade>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == null || e.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<Loan>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.Employee.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<Advance>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.Employee.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<Settlement>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.Employee.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<LeaveEncash>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.Employee.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<EmployeeLeave>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.Employee.CompanyId == CurrentCompanyId));
            modelBuilder.Entity<Attendance>().HasQueryFilter(e => CurrentCompanyId == null || e.Employee.CompanyId == CurrentCompanyId);

            base.OnModelCreating(modelBuilder);
        }

        public override async Task<int> SaveChangesAsync(
            CancellationToken cancellationToken = default)
        {
            var now = DateTime.UtcNow;
            var actor = string.IsNullOrWhiteSpace(_currentuser.UserId) ? "system" : _currentuser.UserId;
            StampAndGuardCompany();

            foreach (var entry in ChangeTracker.Entries<BaseEntity>())
            {
                if (entry.State == EntityState.Added)
                {
                    entry.Entity.CreatedAt = now;
                    entry.Entity.CreatedBy = _currentuser.UserId;
                    entry.Entity.UpdatedAt = now;
                    entry.Entity.UpdatedBy = _currentuser.UserId;
                }
                else if (entry.State == EntityState.Modified)
                {
                    entry.Entity.UpdatedAt = now;
                    entry.Entity.UpdatedBy = _currentuser.UserId;
                }
            }

            foreach (var entry in ChangeTracker.Entries<AuditableEntity>())
            {
                if (entry.State == EntityState.Deleted)
                {
                    entry.State = EntityState.Modified;
                    entry.Entity.IsDeleted = true;
                    entry.Entity.DeletedAt = now;
                    entry.Entity.DeletedBy = _currentuser.UserId;
                }
            }

            var pendingAudits = CaptureAuditSnapshots();
            var result = await base.SaveChangesAsync(cancellationToken);

            if (pendingAudits.Count > 0)
            {
                var logs = new List<AuditLog>(pendingAudits.Count);
                foreach (var snap in pendingAudits)
                {
                    var entityId = snap.Entry.Entity is SystemDefault sd
                        ? sd.Key
                        : snap.Entry.Entity.Id.ToString();

                    string newJson;
                    if (snap.Action == "Deleted" && snap.Entry.State == EntityState.Detached)
                    {
                        newJson = "{}";
                    }
                    else if (snap.Action == "Updated")
                    {
                        var newDict = new Dictionary<string, object?>();
                        foreach (var propName in snap.ChangedProps)
                        {
                            newDict[propName] = MaskValue(propName, snap.Entry.CurrentValues[propName]);
                        }
                        newJson = JsonSerializer.Serialize(newDict);
                    }
                    else
                    {
                        newJson = BuildAllPropsJson(snap.Entry.CurrentValues);
                    }

                    logs.Add(new AuditLog
                    {
                        EntityName = Truncate(snap.EntityName, 100),
                        EntityId = Truncate(string.IsNullOrEmpty(entityId) ? "0" : entityId, 1000),
                        Action = snap.Action,
                        OldValues = snap.OldValues == null ? null : Truncate(snap.OldValues, 10000),
                        NewValues = Truncate(newJson, 10000),
                        ChangedBy = Truncate(actor, 100),
                        ChangedAt = now,
                        CreatedAt = now,
                        UpdatedAt = now,
                        CreatedBy = actor,
                        UpdatedBy = actor
                    });
                }

                AuditLogs.AddRange(logs);
                await base.SaveChangesAsync(cancellationToken);
            }

            return result;
        }

        /// <summary>Stamps CompanyId on new company-owned rows and blocks cross-company writes for scoped callers.</summary>
        private void StampAndGuardCompany()
        {
            var scoped = _currentuser?.CompanyId;

            foreach (var entry in ChangeTracker.Entries<Department>().Where(e => e.State == EntityState.Added))
                if (entry.Entity.CompanyId == 0 && scoped is int c0 && c0 > 0) entry.Entity.CompanyId = c0;

            foreach (var entry in ChangeTracker.Entries<Employee>().Where(e => e.State == EntityState.Added))
            {
                if (entry.Entity.CompanyId is null or 0)
                {
                    if (scoped is int c1 && c1 > 0) entry.Entity.CompanyId = c1;
                    else if (entry.Entity.Department != null && entry.Entity.Department.CompanyId > 0) entry.Entity.CompanyId = entry.Entity.Department.CompanyId;
                    else if (entry.Entity.DepartmentId > 0)
                        entry.Entity.CompanyId = Departments.IgnoreQueryFilters().Where(d => d.Id == entry.Entity.DepartmentId).Select(d => (int?)d.CompanyId).FirstOrDefault();
                }
            }

            foreach (var entry in ChangeTracker.Entries<PayrollRun>().Where(e => e.State == EntityState.Added))
                if (entry.Entity.CompanyId is null or 0 && scoped is int c2 && c2 > 0) entry.Entity.CompanyId = c2;
            foreach (var entry in ChangeTracker.Entries<Designation>().Where(e => e.State == EntityState.Added))
                if (entry.Entity.CompanyId is null or 0 && scoped is int c3 && c3 > 0) entry.Entity.CompanyId = c3;
            foreach (var entry in ChangeTracker.Entries<Grade>().Where(e => e.State == EntityState.Added))
                if (entry.Entity.CompanyId is null or 0 && scoped is int c4 && c4 > 0) entry.Entity.CompanyId = c4;
            foreach (var entry in ChangeTracker.Entries<IntegrationConnection>().Where(e => e.State == EntityState.Added))
                if (entry.Entity.CompanyId == 0 && scoped is int c5 && c5 > 0) entry.Entity.CompanyId = c5;
            foreach (var entry in ChangeTracker.Entries<FinanceSyncEvent>().Where(e => e.State == EntityState.Added))
                if (entry.Entity.CompanyId == 0 && scoped is int c6 && c6 > 0) entry.Entity.CompanyId = c6;

            if (scoped is not int lockedTo || lockedTo <= 0) return;

            foreach (var entry in ChangeTracker.Entries<Employee>().Where(e => e.State == EntityState.Added || e.State == EntityState.Modified))
                if (entry.Entity.CompanyId is int ec && ec != lockedTo)
                    throw new UnauthorizedAccessException("Cross-company write blocked.");
            foreach (var entry in ChangeTracker.Entries<Department>().Where(e => e.State == EntityState.Added || e.State == EntityState.Modified))
                if (entry.Entity.CompanyId != lockedTo)
                    throw new UnauthorizedAccessException("Cross-company write blocked.");
            foreach (var entry in ChangeTracker.Entries<PayrollRun>().Where(e => e.State == EntityState.Added || e.State == EntityState.Modified))
                if (entry.Entity.CompanyId is int pc && pc != lockedTo)
                    throw new UnauthorizedAccessException("Cross-company write blocked.");
            foreach (var entry in ChangeTracker.Entries<FinanceSyncEvent>().Where(e => e.State == EntityState.Added || e.State == EntityState.Modified))
                if (entry.Entity.CompanyId != lockedTo)
                    throw new UnauthorizedAccessException("Cross-company write blocked.");
        }

        private List<PendingAudit> CaptureAuditSnapshots()
        {
            var list = new List<PendingAudit>();
            foreach (var entry in ChangeTracker.Entries<BaseEntity>())
            {
                if (entry.State != EntityState.Added &&
                    entry.State != EntityState.Modified &&
                    entry.State != EntityState.Deleted)
                {
                    continue;
                }

                var entityName = entry.Metadata.ClrType.Name;
                if (entityName == nameof(AuditLog) || entityName == nameof(Notification))
                    continue;

                if (entry.State == EntityState.Added &&
                    (entityName == nameof(Attendance) ||
                     entityName == nameof(PayrollDetail) ||
                     entityName == nameof(LoanInstallment)))
                {
                    continue;
                }

                string action;
                if (entry.State == EntityState.Added)
                {
                    action = "Created";
                }
                else if (entry.State == EntityState.Deleted)
                {
                    action = "Deleted";
                }
                else
                {
                    var isSoftDelete = entry.Entity is AuditableEntity
                        && entry.Property(nameof(AuditableEntity.IsDeleted)).IsModified
                        && Equals(entry.OriginalValues[nameof(AuditableEntity.IsDeleted)], false)
                        && Equals(entry.CurrentValues[nameof(AuditableEntity.IsDeleted)], true);
                    action = isSoftDelete ? "Deleted" : "Updated";
                }

                if (action == "Created")
                {
                    list.Add(new PendingAudit(entry, entityName, action, null, new List<string>()));
                }
                else if (action == "Deleted")
                {
                    var oldJson = BuildAllPropsJson(entry.OriginalValues);
                    list.Add(new PendingAudit(entry, entityName, action, oldJson, new List<string>()));
                }
                else
                {
                    var changedProps = new List<string>();
                    var oldDict = new Dictionary<string, object?>();
                    foreach (var prop in entry.Properties)
                    {
                        var name = prop.Metadata.Name;
                        if (_ignoredChangeProps.Contains(name))
                            continue;
                        if (prop.IsModified || !Equals(prop.OriginalValue, prop.CurrentValue))
                        {
                            if (!Equals(prop.OriginalValue, prop.CurrentValue))
                            {
                                changedProps.Add(name);
                                oldDict[name] = MaskValue(name, prop.OriginalValue);
                            }
                        }
                    }

                    if (changedProps.Count == 0)
                        continue;

                    list.Add(new PendingAudit(entry, entityName, action, JsonSerializer.Serialize(oldDict), changedProps));
                }
            }
            return list;
        }

        private static string BuildAllPropsJson(PropertyValues values)
        {
            var dict = new Dictionary<string, object?>();
            foreach (var prop in values.Properties)
            {
                dict[prop.Name] = MaskValue(prop.Name, values[prop]);
            }
            return JsonSerializer.Serialize(dict);
        }

        private static object? MaskValue(string propName, object? val)
        {
            if (val != null && _sensitiveProps.Contains(propName))
                return "***";
            return val;
        }

        private static string Truncate(string s, int maxLen) =>
            s.Length <= maxLen ? s : s[..maxLen];

        private sealed record PendingAudit(
            EntityEntry<BaseEntity> Entry,
            string EntityName,
            string Action,
            string? OldValues,
            List<string> ChangedProps);


    }
}
       







    

