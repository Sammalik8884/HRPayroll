using System.Text.Json;
using Domain.Entities;
using Domain.Enums;
using Domain.Interfaces;
using Infrastructure.Persistence;
using Infrastructure.Services;
using Infrastructure.Services.Integration;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;

namespace HRPayroll.Tests.Integration
{
    /// <summary>Company isolation + finance outbox, against an in-memory model (same query filters / stamping as production).</summary>
    public class CompanyIsolationAndFinanceTests
    {
        private static HRPayrollDbContext NewDb(string name, CurrentUserService user)
        {
            var options = new DbContextOptionsBuilder<HRPayrollDbContext>().UseInMemoryDatabase(name).Options;
            return new HRPayrollDbContext(user, options);
        }

        private sealed class NullHttpContextAccessor : IHttpContextAccessor { public HttpContext? HttpContext { get; set; } }

        private static CurrentUserService NewUser() => new(new NullHttpContextAccessor());

        private static async Task<(int a, int b)> SeedTwoCompaniesAsync(HRPayrollDbContext db)
        {
            var ca = new Company { Name = "Company A", Currency = "PKR" };
            var cb = new Company { Name = "Company B", Currency = "USD" };
            db.Companies.AddRange(ca, cb);
            // Shared catalog rows (CompanyId = null) so required Employee navigations resolve like in a real database.
            var desig = new Designation { Name = "Technician" };
            var grade = new Grade { Name = "G1", Code = "G1" };
            var status = new EmployeeStatus { Name = "Active" };
            db.Designations.Add(desig); db.Grades.Add(grade); db.EmployeeStatuses.Add(status);
            await db.SaveChangesAsync();

            foreach (var (c, tag) in new[] { (ca, "A"), (cb, "B") })
            {
                var dept = new Department { Name = "Ops " + tag, CompanyId = c.Id };
                db.Departments.Add(dept);
                await db.SaveChangesAsync();
                db.Employees.Add(new Employee
                {
                    FirstName = "Emp", LastName = tag, CNIC = "1234512345671", EmployeeCode = "EMP-1", // identical on purpose
                    DepartmentId = dept.Id, DesignationId = desig.Id, GradeId = grade.Id, EmployeeStatusId = status.Id, BasicSalary = 100000m,
                    JoiningDate = new DateTime(2024, 1, 1), CompanyId = c.Id, IsActive = true
                });
                db.PayrollRuns.Add(new PayrollRun { Year = 2026, Month = 11, CompanyId = c.Id, Status = PayrollRunStatus.Provisional });
                await db.SaveChangesAsync();
            }
            return (ca.Id, cb.Id);
        }

        [Fact]
        public async Task ScopedUser_SeesOnlyOwnCompany_AndUnscopedStandaloneSeesAll()
        {
            var name = Guid.NewGuid().ToString();
            var user = NewUser();
            await using var db = NewDb(name, user);
            var (a, b) = await SeedTwoCompaniesAsync(db);

            Assert.Equal(2, await db.Employees.CountAsync());          // standalone / unscoped: unchanged behaviour
            Assert.Equal(2, await db.PayrollRuns.CountAsync());

            using (user.BeginCompanyScope(a))
            {
                Assert.Equal(1, await db.Employees.CountAsync());
                Assert.All(await db.Employees.ToListAsync(), e => Assert.Equal(a, e.CompanyId));
                Assert.Equal(1, await db.PayrollRuns.CountAsync(r => r.Year == 2026 && r.Month == 11));
                Assert.Equal(1, await db.Companies.CountAsync());
                Assert.Equal(1, await db.Departments.CountAsync());
            }
            using (user.BeginCompanyScope(b))
            {
                Assert.Equal("B", (await db.Employees.SingleAsync()).LastName);
            }
            Assert.Equal(2, await db.Employees.CountAsync());          // scope restored after dispose
        }

        [Fact]
        public async Task ScopedUser_CannotWriteIntoAnotherCompany()
        {
            var user = NewUser();
            await using var db = NewDb(Guid.NewGuid().ToString(), user);
            var (a, b) = await SeedTwoCompaniesAsync(db);
            var deptB = await db.Departments.IgnoreQueryFilters().FirstAsync(d => d.CompanyId == b);

            using var scope = user.BeginCompanyScope(a);
            db.Employees.Add(new Employee
            {
                FirstName = "Sneaky", LastName = "X", CNIC = "9999999999999", EmployeeCode = "X-1", DepartmentId = deptB.Id,
                DesignationId = 1, GradeId = 1, EmployeeStatusId = 1, CompanyId = b
            });
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => db.SaveChangesAsync());
        }

        [Fact]
        public async Task NewRows_AreStampedWithTheScopedCompany()
        {
            var user = NewUser();
            await using var db = NewDb(Guid.NewGuid().ToString(), user);
            var (a, _) = await SeedTwoCompaniesAsync(db);
            var deptA = await db.Departments.IgnoreQueryFilters().FirstAsync(d => d.CompanyId == a);

            using (user.BeginCompanyScope(a))
            {
                db.Employees.Add(new Employee
                {
                    FirstName = "New", LastName = "Hire", CNIC = "5555555555555", EmployeeCode = "EMP-9", DepartmentId = deptA.Id,
                    DesignationId = 1, GradeId = 1, EmployeeStatusId = 1
                });
                db.PayrollRuns.Add(new PayrollRun { Year = 2026, Month = 12 });
                await db.SaveChangesAsync();
            }
            Assert.Equal(a, (await db.Employees.IgnoreQueryFilters().SingleAsync(e => e.FirstName == "New")).CompanyId);
            Assert.Equal(a, (await db.PayrollRuns.IgnoreQueryFilters().SingleAsync(r => r.Month == 12)).CompanyId);
        }

        private static async Task<int> SeedFinalizedRunAsync(HRPayrollDbContext db, int companyId)
        {
            var dept = await db.Departments.IgnoreQueryFilters().FirstAsync(d => d.CompanyId == companyId);
            var emp = await db.Employees.IgnoreQueryFilters().FirstAsync(e => e.CompanyId == companyId);
            var run = await db.PayrollRuns.IgnoreQueryFilters().FirstAsync(r => r.CompanyId == companyId);
            run.Status = PayrollRunStatus.Final;
            db.PayrollDetails.Add(new PayrollDetail
            {
                PayrollRunId = run.Id, EmployeeId = emp.Id, BasicSalary = 100000m, TotalAllowances = 20000m, OvertimeAmount = 5000m,
                GrossSalary = 125000m, EOBI = 370m, SESSI = 0m, TotalFundsEmployee = 2000m, TotalFundsEmployer = 2000m,
                LoanDeduction = 5000m, AdvanceDeduction = 10000m, TotalDeductions = 1000m, NetSalary = 106630m,
                BreakdownJson = "{\"eobiEmployer\":1850}"
            });
            await db.SaveChangesAsync();
            _ = dept;
            return run.Id;
        }

        [Fact]
        public async Task PayrollFinalize_WithoutErp_RecordsStandaloneEvent_AndPayloadBalances_AndIsIdempotent()
        {
            var user = NewUser();
            await using var db = NewDb(Guid.NewGuid().ToString(), user);
            var (a, _) = await SeedTwoCompaniesAsync(db);
            var runId = await SeedFinalizedRunAsync(db, a);
            var svc = new FinanceIntegrationService(db, user, NullLogger<FinanceIntegrationService>.Instance);

            await svc.PublishPayrollRunFinalizedAsync(runId);
            await svc.PublishPayrollRunFinalizedAsync(runId); // replay must not duplicate

            var ev = await db.FinanceSyncEvents.IgnoreQueryFilters().SingleAsync();
            Assert.Equal(a, ev.CompanyId);
            Assert.Equal("StandaloneRecorded", ev.SyncStatus);
            Assert.Equal("Standalone", (await db.PayrollRuns.IgnoreQueryFilters().FirstAsync(r => r.Id == runId)).ErpSyncStatus);

            var root = JsonDocument.Parse(ev.PayloadJson).RootElement;
            var t = root.GetProperty("totals");
            decimal D(string n) => t.GetProperty(n).GetDecimal();
            var debits = D("gross") + D("eobiEmployer") + D("fundsEmployer");
            var credits = D("net") + D("eobiEmployee") + D("eobiEmployer") + D("sessi") + D("fundsEmployee") + D("fundsEmployer")
                          + D("loanDeduction") + D("advanceDeduction") + D("otherDeductions");
            Assert.Equal(debits, credits);
            Assert.True(D("eobiEmployer") == 1850m, ev.PayloadJson);
            Assert.Equal("PR-2026-11", ev.ReferenceCode);
        }

        [Fact]
        public async Task OfflineErp_NeverBreaksHrm_EventStaysPendingForRetry()
        {
            var user = NewUser();
            await using var db = NewDb(Guid.NewGuid().ToString(), user);
            var (a, _) = await SeedTwoCompaniesAsync(db);
            db.IntegrationConnections.Add(new IntegrationConnection
            {
                CompanyId = a, TargetProduct = "mytecherp", ExternalTenantId = "1", ExternalCompanyName = "A",
                BaseApiUrl = "http://127.0.0.1:9", SharedSecret = new string('a', 64), IsEnabled = true, AutoPushFinances = true
            });
            await db.SaveChangesAsync();
            var runId = await SeedFinalizedRunAsync(db, a);
            var svc = new FinanceIntegrationService(db, user, NullLogger<FinanceIntegrationService>.Instance);

            await svc.PublishPayrollRunFinalizedAsync(runId); // must not throw

            var ev = await db.FinanceSyncEvents.IgnoreQueryFilters().SingleAsync();
            Assert.Equal("Pending", ev.SyncStatus);
            Assert.False(string.IsNullOrEmpty(ev.LastError));
            Assert.Equal("Pending", (await db.PayrollRuns.IgnoreQueryFilters().FirstAsync(r => r.Id == runId)).ErpSyncStatus);
        }

        [Fact]
        public void Signature_IsDeterministicHex_AndDependsOnSecretTimestampAndBody()
        {
            var s1 = FinanceIntegrationService.Sign("secret", "1700000000", "{}");
            Assert.Equal(64, s1.Length);
            Assert.Equal(s1, FinanceIntegrationService.Sign("secret", "1700000000", "{}"));
            Assert.NotEqual(s1, FinanceIntegrationService.Sign("other", "1700000000", "{}"));
            Assert.NotEqual(s1, FinanceIntegrationService.Sign("secret", "1700000001", "{}"));
            Assert.NotEqual(s1, FinanceIntegrationService.Sign("secret", "1700000000", "{ }"));
        }

        [Fact]
        public async Task SsoTicket_IsDatabaseBacked_Hashed_AndSingleUse()
        {
            var user = NewUser();
            await using var db = NewDb(Guid.NewGuid().ToString(), user);
            var rawTicket = "0123456789abcdef0123456789abcdef0123456789abcdef";
            var hash = IntegrationConnectorService.HashTicket(rawTicket);
            Assert.Equal(64, hash.Length);
            Assert.NotEqual(rawTicket, hash);

            db.IntegrationSsoTickets.Add(new IntegrationSsoTicket
            {
                TicketHash = hash,
                UserId = 42,
                CompanyId = 1,
                ExpiresAt = DateTime.UtcNow.AddSeconds(60)
            });
            await db.SaveChangesAsync();

            var found = await db.IntegrationSsoTickets.FirstOrDefaultAsync(t => t.TicketHash == hash && t.ConsumedAt == null && t.ExpiresAt > DateTime.UtcNow);
            Assert.NotNull(found);
            found!.ConsumedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();

            var replay = await db.IntegrationSsoTickets.FirstOrDefaultAsync(t => t.TicketHash == hash && t.ConsumedAt == null && t.ExpiresAt > DateTime.UtcNow);
            Assert.Null(replay);
        }
    }
}
