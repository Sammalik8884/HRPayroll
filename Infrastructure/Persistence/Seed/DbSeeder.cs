using Application.Security;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Infrastructure.Persistence.Seed
{
    public static class DbSeeder
    {
        private static readonly (string Name, string Description, string[] Codes)[] DefaultRoles =
        {
            ("Admin", "Full system administrator access", new[] { Permissions.Wildcard }),
            ("HR Manager", "Human resources, master data, leave, attendance and employee management", new[]
            {
                Permissions.EmployeesView, Permissions.EmployeesManage, Permissions.EmployeesDelete,
                Permissions.DocumentsManage, Permissions.SalaryManage, Permissions.HierarchyManage,
                Permissions.AttendanceView, Permissions.AttendanceManage,
                Permissions.LeaveView, Permissions.LeaveApply, Permissions.LeaveApprove, Permissions.LeaveManage,
                Permissions.LoansView, Permissions.LoansManage,
                Permissions.AdvancesRequest, Permissions.AdvancesApprove, Permissions.AdvancesManage,
                Permissions.SettlementManage, Permissions.ReportsView, Permissions.MasterDataManage,
                Permissions.PayrollView, Permissions.PayslipsView
            }),
            ("Payroll Officer", "Payroll configuration, execution, loans, advances and slips", new[]
            {
                Permissions.EmployeesView, Permissions.AttendanceView, Permissions.LeaveView, Permissions.LeaveApply,
                Permissions.LoansView, Permissions.LoansManage,
                Permissions.AdvancesRequest, Permissions.AdvancesApprove, Permissions.AdvancesManage,
                Permissions.PayrollSetupManage, Permissions.PayrollView, Permissions.PayrollRun, Permissions.PayrollFinalize,
                Permissions.PayslipsView, Permissions.SettlementManage, Permissions.ReportsView
            }),
            ("Manager", "Team supervision and manager approvals", new[]
            {
                Permissions.EmployeesView, Permissions.AttendanceView, Permissions.LeaveView, Permissions.LeaveApply,
                Permissions.LeaveApprove, Permissions.AdvancesRequest, Permissions.AdvancesApprove,
                Permissions.PayslipsView, Permissions.ReportsView
            }),
            ("Employee", "Self-service leave, advance requests and payslips", new[]
            {
                Permissions.LeaveApply, Permissions.AdvancesRequest, Permissions.PayslipsView
            })
        };

        private static readonly (string Key, string Value)[] DefaultSettings =
        {
            ("EOBI.Enabled", "true"),
            ("EOBI.EmployeeRate", "0.01"),
            ("EOBI.EmployerRate", "0.05"),
            ("EOBI.MinimumWage", "37000"),
            ("SESSI.Enabled", "false"),
            ("SESSI.Rate", "0.06"),
            ("Payroll.DaysBasis", "30"),
            ("Payroll.DailyHours", "8"),
            ("Payroll.LateDaysPerAbsent", "3"),
            ("Payroll.AllowNegativeNet", "false"),
            ("Attendance.WeekendDays", "Saturday,Sunday"),
            ("Attendance.DefaultShiftId", ""),
            ("Gratuity.DaysPerYear", "30"),
            ("Gratuity.MinYears", "1"),
            ("Employee.CodePrefix", "EMP"),
            ("Employee.CodeFormat", "Sequential")
        };

        public static async Task SeedAsync(HRPayrollDbContext db, ILogger logger)
        {
            // 0. Multi-company bootstrap: guarantee one default company and backfill legacy rows.
            if (!await db.Companies.IgnoreQueryFilters().AnyAsync(c => !c.IsDeleted))
            {
                await db.Companies.AddAsync(new Company { Name = "Enterprise Default Company", IsActive = true });
                await db.SaveChangesAsync();
                logger.LogInformation("Seeded default company (standalone HRM mode).");
            }

            await db.Database.ExecuteSqlRawAsync(
                "UPDATE e SET e.CompanyId = d.CompanyId FROM Employees e INNER JOIN Departments d ON d.Id = e.DepartmentId WHERE e.CompanyId IS NULL");
            await db.Database.ExecuteSqlRawAsync(
                "UPDATE PayRollRuns SET CompanyId = (SELECT MIN(Id) FROM Companies WHERE IsDeleted = 0) WHERE CompanyId IS NULL");
            await db.Database.ExecuteSqlRawAsync(
                "UPDATE e SET e.UserId = u.Id FROM Employees e INNER JOIN Users u ON u.EmployeeId = e.Id WHERE e.UserId IS NULL AND u.IsDeleted = 0 AND e.IsDeleted = 0");

            // 1. Seed Roles
            var existingRoles = await db.Roles.ToListAsync();
            var roleMap = existingRoles.ToDictionary(r => r.Name, StringComparer.OrdinalIgnoreCase);
            var rolesAdded = false;

            foreach (var (name, desc, _) in DefaultRoles)
            {
                if (!roleMap.ContainsKey(name))
                {
                    var role = new Role { Name = name, Description = desc, IsActive = true };
                    await db.Roles.AddAsync(role);
                    roleMap[name] = role;
                    rolesAdded = true;
                }
            }

            if (rolesAdded)
            {
                await db.SaveChangesAsync();
            }

            // 2. Seed missing RolePermissions
            var existingPerms = await db.RolePermissions.AsNoTracking().ToListAsync();
            var permLookup = existingPerms
                .GroupBy(p => p.RoleId)
                .ToDictionary(g => g.Key, g => g.Select(x => x.PermissionCode).ToHashSet(StringComparer.OrdinalIgnoreCase));

            var permsAdded = false;
            foreach (var (name, _, codes) in DefaultRoles)
            {
                var role = roleMap[name];
                permLookup.TryGetValue(role.Id, out var currentSet);
                currentSet ??= new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                foreach (var code in codes)
                {
                    if (!currentSet.Contains(code))
                    {
                        await db.RolePermissions.AddAsync(new RolePermission
                        {
                            RoleId = role.Id,
                            PermissionCode = code
                        });
                        permsAdded = true;
                    }
                }
            }

            if (permsAdded)
            {
                await db.SaveChangesAsync();
            }

            // 3. Bootstrap Admin: if NO user holds Admin, assign Admin to every existing user with NO roles
            var adminRole = roleMap["Admin"];
            var hasAnyAdmin = await db.UserRoles.AnyAsync(ur => ur.RoleId == adminRole.Id);
            if (!hasAnyAdmin)
            {
                var usersWithoutRoles = await db.Users
                    .Where(u => !db.UserRoles.Any(ur => ur.UserId == u.Id))
                    .ToListAsync();

                if (usersWithoutRoles.Count > 0)
                {
                    foreach (var u in usersWithoutRoles)
                    {
                        await db.UserRoles.AddAsync(new UserRole { UserId = u.Id, RoleId = adminRole.Id });
                    }
                    await db.SaveChangesAsync();
                    logger.LogInformation("Bootstrap: assigned Admin role to {Count} existing user(s) without roles.", usersWithoutRoles.Count);
                }
            }

            // 4. Seed missing SystemDefaults
            var existingKeys = (await db.SystemDefaults.AsNoTracking().Select(s => s.Key).ToListAsync())
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var defaultsAdded = false;
            foreach (var (k, v) in DefaultSettings)
            {
                if (!existingKeys.Contains(k))
                {
                    await db.SystemDefaults.AddAsync(new SystemDefault { Key = k, Value = v });
                    defaultsAdded = true;
                }
            }

            if (defaultsAdded)
            {
                await db.SaveChangesAsync();
            }
        }
    }
}
