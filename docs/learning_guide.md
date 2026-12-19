# Enterprise HRM & Payroll — 20-Part Engineering Learning Guide

This guide walks you through the entire **Enterprise HRM & Payroll** codebase (`HRPayroll.sln` + `frontend/`) in the exact 20-part order from your engineering roadmap. Rather than abstract toy examples, every part points you to the **actual files, patterns, SQL exercises, and tests** implemented in this repository.

---

## How to Use This Guide

### Recommended Study Order
Follow the 5 sessions sequentially (`Part 1` → `Part 20`), because each layer builds directly on the abstractions beneath it:
1. **Session 1 (Parts 1–5):** Clean Architecture, Domain Models, EF Core DbContext, Auth/JWT/RBAC
2. **Session 2 (Parts 6–10):** Master Data, Paged APIs, Employee Core, Documents/Salary Increments, Org Hierarchy
3. **Session 3 (Parts 11–14):** Attendance Engine, Biometric Import/Ramzan/Rosters, Leaves, Loans & Advances + Unit Tests
4. **Session 4 (Parts 15–18):** Payroll Setup & Resolver, Overrides, 13-Step Payroll Chain Engine, Payroll Runs, PDF Payslips & Settlements
5. **Session 5 (Parts 19–20):** Reporting (`GROUPING SETS`, CSV/Excel/PDF), Audit Logs, Notifications, Live Dashboard, Bulk Excel Import/Export

### Prerequisites
- C# fundamentals (interfaces, generics, LINQ, `async`/`await`)
- Relational SQL basics (`SELECT`, `JOIN`, `GROUP BY`, indexes, transactions)
- React & TypeScript basics (hooks, functional components, async state)
- `.NET 10 SDK`, SQL Server LocalDB (`(localdb)\mssqllocaldb`), Node.js 18+

### Running the App & Tests Locally
1. Apply database migrations:
   ```powershell
   dotnet ef database update --project Infrastructure --startup-project EnterpriseHRM
   ```
2. Run the unit tests (`59` tests across Calculators, Payroll, and Reports):
   ```powershell
   dotnet test HRPayroll.sln
   ```
3. Start the backend (`http://localhost:5276`, Swagger at `/swagger`):
   ```powershell
   dotnet run --project EnterpriseHRM
   ```
4. Start the responsive React frontend (`http://localhost:5173`):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

---

## SESSION 1 — FOUNDATION (Parts 1–5)

### PART 1 — Solution Structure & Core Infrastructure
**Time estimate:** 3–4 days (Depends on: Nothing — start here)

**Concept to learn FIRST (the WHY):**
- **Dependency Inversion Principle (DIP) & Clean Architecture:** Business rules (`Application`) and entities (`Domain`) must never depend on EF Core, SQL Server, or HTTP. Dependencies point inward: `EnterpriseHRM` → `Infrastructure` → `Application` → `Domain`. That lets pure domain calculators run in sub-second unit tests with zero database.
- **IoC Lifetimes:** `Scoped` (one per HTTP request — required for `DbContext` and `IUnitOfWork`), `Singleton` (one for app lifetime — safe for stateless calculators and caches like `JwtService`, `PasswordHasher`, `PayrollCalculator`), `Transient` (new per injection). Never inject a `Scoped` service into a `Singleton` (captive dependency bug).
- **CI/CD Automation:** Even before feature code, a GitHub Actions pipeline builds and tests every commit to `main`/`dev`.

**Where it lives in this codebase:**
- [Domain.csproj](file:///D:/Enterprise_HRM/Domain/Domain.csproj), [Application.csproj](file:///D:/Enterprise_HRM/Application/Application.csproj), [Infrastructure.csproj](file:///D:/Enterprise_HRM/Infrastructure/Infrastructure.csproj), [HRPayroll.API.csproj](file:///D:/Enterprise_HRM/EnterpriseHRM/HRPayroll.API.csproj)
- [BaseEntity.cs](file:///D:/Enterprise_HRM/Domain/Common/BaseEntity.cs), [AuditableEntity.cs](file:///D:/Enterprise_HRM/Domain/Common/AuditableEntity.cs)
- [IRepository.cs](file:///D:/Enterprise_HRM/Domain/Interfaces/IRepository.cs), [IUnitOfWork.cs](file:///D:/Enterprise_HRM/Domain/Interfaces/IUnitOfWork.cs), [ICurrentUserService.cs](file:///D:/Enterprise_HRM/Domain/Interfaces/ICurrentUserService.cs)
- [ApiResponse.cs](file:///D:/Enterprise_HRM/Application/Common/ApiResponse.cs), [PagedQuery.cs](file:///D:/Enterprise_HRM/Application/Common/PagedQuery.cs), [PagedResult.cs](file:///D:/Enterprise_HRM/Application/Common/PagedResult.cs), [DomainException.cs](file:///D:/Enterprise_HRM/Application/Exceptions/DomainException.cs)
- [Program.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Program.cs), [ExceptionMiddleware.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Middleware/ExceptionMiddleware.cs), [CorrelationIdMiddleware.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Middleware/CorrelationIdMiddleware.cs), [ValidationFilter.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Filters/ValidationFilter.cs)
- [build.yml](file:///D:/Enterprise_HRM/.github/workflows/build.yml)

**Day-by-Day Study Plan:**
- **Day 1:** Read the 4 `.csproj` files to verify project references. Notice `Domain` has zero NuGet packages.
- **Day 2:** Read `BaseEntity`, `AuditableEntity`, `IRepository<T>`, and `IUnitOfWork`. Trace why `IUnitOfWork` exposes `BeginTransactionAsync()` and `SaveChangesAsync()`.
- **Day 3:** Read `Program.cs` lines 55–165 and `ExceptionMiddleware.cs`. Notice which services are `Scoped` vs `Singleton` and how `DomainException` subclasses map to HTTP `404`/`409`/`422`.
- **Day 4:** Read [build.yml](file:///D:/Enterprise_HRM/.github/workflows/build.yml) and `CorrelationIdMiddleware.cs`. Modify a harmless test or log message and re-run `dotnet build HRPayroll.sln`.

**SQL Exercise:**
Write raw T-SQL creating `Companies(Id, Name)`, `Departments(Id, Name, CompanyId FK)`, and `Employees(Id, FirstName, DepartmentId FK, IsActive)`. Query active employee names joined with their department name, and create the non-clustered index on `Employees(DepartmentId)` that eliminates a table scan.

**Pass/Fail Self-Check:**
Can you explain why `DbContext` is registered `Scoped` while `PayrollCalculator` is registered `Singleton`, and what breaks if you inject `HRPayrollDbContext` into a `Singleton`?

**Common Mistakes:**
- Referencing `Microsoft.EntityFrameworkCore` inside `Domain` or `Application`.
- Catching exceptions inside controllers instead of letting `ExceptionMiddleware` format `ApiResponse<object>`.

**Stretch Goal:**
Add a custom `X-Response-Time-Ms` header in `CorrelationIdMiddleware` using `Stopwatch.GetTimestamp()`.

---

### PART 2 — Domain Entities Group 1: Organization & Employee
**Time estimate:** 3–4 days (Depends on: Part 1)

**Concept to learn FIRST (the WHY):**
- **Normalization & Rich Domain Classification:** Separating `Company`, `Department`, `Designation`, `Grade`, `Section`, `Shift`, `EmployeeStatus`, and `Location` avoids repeating text labels across thousands of employee rows and lets policies (leaves, allowances, OT multipliers) attach cleanly to `GradeId` or `DepartmentId`.
- **Soft Delete (`IsDeleted`) vs Deactivation (`IsActive`):** An employee who resigned (`IsActive = false`) must still appear in historical payroll runs, settlements, and audit logs. Soft deletes (`IsDeleted = true`) preserve referential history.

**Where it lives in this codebase:**
- [Company.cs](file:///D:/Enterprise_HRM/Domain/Entities/Company.cs), [Department.cs](file:///D:/Enterprise_HRM/Domain/Entities/Department.cs), [Designation.cs](file:///D:/Enterprise_HRM/Domain/Entities/Designation.cs), [Grade.cs](file:///D:/Enterprise_HRM/Domain/Entities/Grade.cs), [Section.cs](file:///D:/Enterprise_HRM/Domain/Entities/Section.cs), [Shift.cs](file:///D:/Enterprise_HRM/Domain/Entities/Shift.cs), [EmployeeStatus.cs](file:///D:/Enterprise_HRM/Domain/Entities/EmployeeStatus.cs)
- [Location.cs](file:///D:/Enterprise_HRM/Domain/Entities/Location.cs), [GeoLocation.cs](file:///D:/Enterprise_HRM/Domain/Entities/GeoLocation.cs), [DepartmentLocation.cs](file:///D:/Enterprise_HRM/Domain/Entities/DepartmentLocation.cs)
- [Employee.cs](file:///D:/Enterprise_HRM/Domain/Entities/Employee.cs), [EmployeeDocument.cs](file:///D:/Enterprise_HRM/Domain/Entities/EmployeeDocument.cs), [EmployeeReference.cs](file:///D:/Enterprise_HRM/Domain/Entities/EmployeeReference.cs), [SalaryIncrement.cs](file:///D:/Enterprise_HRM/Domain/Entities/SalaryIncrement.cs), [HierarchyPrivilege.cs](file:///D:/Enterprise_HRM/Domain/Entities/HierarchyPrivilege.cs)
- [GenderEnum.cs](file:///D:/Enterprise_HRM/Domain/Enums/GenderEnum.cs)

**Day-by-Day Study Plan:**
- **Day 1:** Read `Company.cs`, `Department.cs`, `Grade.cs`, `Shift.cs` (note `IsOvernight` and grace period properties).
- **Day 2:** Read `Employee.cs` from top to bottom. Group its ~40 properties into the 9 logical onboarding sections (Personal, Employment, Org Placement, Compensation, Bank, Tax, Photo, Login Link, Manager).
- **Day 3:** Read `EmployeeDocument.cs`, `SalaryIncrement.cs`, and `HierarchyPrivilege.cs`. Trace self-referencing `ReportingManagerId` on `Employee`.

**SQL Exercise:**
Write a SQL query joining `Employees`, `Departments`, `Grades`, and `Designations` to return active employees earning above `80000`, sorted by `Grade.Name` then `BasicSalary DESC`.

**Pass/Fail Self-Check:**
Why does `Employee` store both `UserId` (nullable FK) and `ReportingManagerId` (nullable self-FK) instead of assuming every employee has a login user?

**Common Mistakes:**
- Using `float`/`double` instead of `decimal(18,2)` for `BasicSalary`.
- Allowing cascading deletes on self-referencing `ReportingManagerId`.

**Stretch Goal:**
Map how a single `Employee` could optionally belong to multiple `Sections` or `Locations` via a junction entity like `DepartmentLocation.cs`.

---

### PART 3 — Domain Entities Group 2: Attendance, Leave, Payroll & System
**Time estimate:** 3–4 days (Depends on: Part 2)

**Concept to learn FIRST (the WHY):**
- **Snapshots vs Master Configuration:** `GradeAllowance` is mutable policy config, whereas `PayrollDetail` is a financial snapshot for a specific `PayrollRun`. Changing an employee's salary or allowance next month must never alter last month's finalized `PayrollDetail`.
- **Append-Only Ledgers:** `AuditLog`, `Attendance`, `SalaryIncrement`, `LeaveForward`, and `LoanInstallment` track point-in-time state cleanly using enums (`AttendanceStatus`, `LeaveStatus`, `LoanStatus`, `AdvanceStatus`, `PayrollRunStatus`).

**Where it lives in this codebase:**
- [Attendance.cs](file:///D:/Enterprise_HRM/Domain/Entities/Attendance.cs), [RamzanSetting.cs](file:///D:/Enterprise_HRM/Domain/Entities/RamzanSetting.cs), [RamzanShift.cs](file:///D:/Enterprise_HRM/Domain/Entities/RamzanShift.cs), [Roster.cs](file:///D:/Enterprise_HRM/Domain/Entities/Roster.cs), [PublicHoliday.cs](file:///D:/Enterprise_HRM/Domain/Entities/PublicHoliday.cs), [FiscalCalendar.cs](file:///D:/Enterprise_HRM/Domain/Entities/FiscalCalendar.cs)
- [LeaveType.cs](file:///D:/Enterprise_HRM/Domain/Entities/LeaveType.cs), [GradeLeave.cs](file:///D:/Enterprise_HRM/Domain/Entities/GradeLeave.cs), [EmployeeLeave.cs](file:///D:/Enterprise_HRM/Domain/Entities/EmployeeLeave.cs), [LeaveForward.cs](file:///D:/Enterprise_HRM/Domain/Entities/LeaveForward.cs), [LeaveEncash.cs](file:///D:/Enterprise_HRM/Domain/Entities/LeaveEncash.cs)
- [Loan.cs](file:///D:/Enterprise_HRM/Domain/Entities/Loan.cs), [LoanInstallment.cs](file:///D:/Enterprise_HRM/Domain/Entities/LoanInstallment.cs), [Advance.cs](file:///D:/Enterprise_HRM/Domain/Entities/Advance.cs), [AdvanceRule.cs](file:///D:/Enterprise_HRM/Domain/Entities/AdvanceRule.cs), [GradeAdvance.cs](file:///D:/Enterprise_HRM/Domain/Entities/GradeAdvance.cs)
- [PayrollRun.cs](file:///D:/Enterprise_HRM/Domain/Entities/PayrollRun.cs), [PayrollDetail.cs](file:///D:/Enterprise_HRM/Domain/Entities/PayrollDetail.cs), [Settlement.cs](file:///D:/Enterprise_HRM/Domain/Entities/Settlement.cs), [AuditLog.cs](file:///D:/Enterprise_HRM/Domain/Entities/AuditLog.cs), [Notification.cs](file:///D:/Enterprise_HRM/Domain/Entities/Notification.cs), [SystemDefault.cs](file:///D:/Enterprise_HRM/Domain/Entities/SystemDefault.cs)
- Enums: [AttendanceStatus.cs](file:///D:/Enterprise_HRM/Domain/Enums/AttendanceStatus.cs), [LeaveStatus.cs](file:///D:/Enterprise_HRM/Domain/Enums/LeaveStatus.cs), [LoanStatus.cs](file:///D:/Enterprise_HRM/Domain/Enums/LoanStatus.cs), [AdvanceStatus.cs](file:///D:/Enterprise_HRM/Domain/Enums/AdvanceStatus.cs), [PayrollRunStatus.cs](file:///D:/Enterprise_HRM/Domain/Enums/PayrollRunStatus.cs)

**Day-by-Day Study Plan:**
- **Day 1:** Read `Attendance.cs`, `RamzanShift.cs`, and `Roster.cs`. Notice `Attendance` does not inherit soft-delete flags (`IsDeleted`) in the same way master records do.
- **Day 2:** Read the Leave and Loan/Advance entities (`EmployeeLeave`, `Loan`, `LoanInstallment`, `Advance`).
- **Day 3:** Read `PayrollRun`, `PayrollDetail`, `Settlement`, `AuditLog`, and `SystemDefault`. Notice how `PayrollDetail` stores serialized breakdown JSON alongside indexed numeric totals.

**SQL Exercise:**
Write a query against `Loans` and `LoanInstallments` returning each employee's active loan amount, total paid installments (`WHERE IsPaid = 1`), and remaining balance.

**Pass/Fail Self-Check:**
Why does `Employee` have `GradeAllowance`/`EmployeeAllowance`/`MonthAllowance` at three distinct levels?

**Common Mistakes:**
- Storing enums as magic numbers in UI payloads instead of strings (`JsonStringEnumConverter` is enabled globally in `Program.cs`).

**Stretch Goal:**
Draw an ER diagram connecting `PayrollRun` → `PayrollDetail` → `LoanInstallment` / `Advance` / `LeaveEncash` recovery links.

---

### PART 4 — DbContext, Configurations, Query Filters & Migrations
**Time estimate:** 4–5 days (Depends on: Part 3)

**Concept to learn FIRST (the WHY):**
- **Fluent API Configurations:** Keeping `IEntityTypeConfiguration<T>` classes separate keeps `HRPayrollDbContext` clean, enforces string max-lengths, decimal precision (`HasPrecision(18, 2)`), filtered unique indexes (`[IsDeleted] = 0`), and `DeleteBehavior.Restrict` so accidental cascades cannot wipe financial data.
- **Automatic Auditing & Global Query Filters:** Overriding `SaveChangesAsync` captures `Created`/`Updated`/`Deleted` changes with masked secrets (`PasswordHash`) in `AuditLog`, while global `HasQueryFilter(e => !e.IsDeleted)` prevents deleted records from leaking into normal queries.

**Where it lives in this codebase:**
- [HRPayrollDbContext.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/HRPayrollDbContext.cs)
- [Repository.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Repository.cs), [UnitOfWork.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/UnitOfWork.cs)
- Entity configurations folder: [EmployeeConfiguration.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Configurations/EmployeeConfiguration.cs), [PayrollDetailConfiguration.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Configurations/PayrollDetailConfiguration.cs), [PayrollRunConfiguration.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Configurations/PayrollRunConfiguration.cs), [AuditLogConfiguration.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Configurations/AuditLogConfiguration.cs), [AttendanceConfiguration.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Configurations/AttendanceConfiguration.cs)
- Migrations: [20260819112735_InitialCreate.cs](file:///D:/Enterprise_HRM/Infrastructure/Migrations/20260819112735_InitialCreate.cs), [20261208145715_Part8to20Modules.cs](file:///D:/Enterprise_HRM/Infrastructure/Migrations/20261208145715_Part8to20Modules.cs)

**Day-by-Day Study Plan:**
- **Day 1:** Read `HRPayrollDbContext.cs`. Trace `ApplyQueryFilters`, `SaveChangesAsync` audit capture, and how temporary keys are handled after `base.SaveChangesAsync`.
- **Day 2:** Read `EmployeeConfiguration.cs` (unique CNIC/EmployeeCode indexes, `Restrict` behaviors) and `PayrollDetailConfiguration.cs` (`PayRollDetails` table mapping).
- **Day 3:** Read `Repository.cs` and `UnitOfWork.cs`. Trace `DbException` uniqueness mapping in `SaveChangesAsync` → HTTP `409 Conflict`.
- **Day 4:** Inspect `20261208145715_Part8to20Modules.cs` and run `dotnet ef migrations list --project Infrastructure --startup-project EnterpriseHRM`.

**SQL Exercise:**
Query `sys.indexes` and `sys.columns` on `Employees` and `PayRollDetails` in SQL Server to see all unique filtered indexes generated by EF Core.

**Pass/Fail Self-Check:**
When checking if a CNIC already exists before creating an employee, why must the query call `.IgnoreQueryFilters()`?

**Common Mistakes:**
- Editing a migration file by hand after it has already been applied to the database.
- Calling `DbContext.SaveChangesAsync()` bypassing `IUnitOfWork` when transactional atomicity across multiple repositories is needed.

**Stretch Goal:**
Add a read-only `DbInterceptor` that logs slow queries (`> 200ms`) via Serilog.

---

### PART 5 — Authentication, JWT, Rate Limiting & Permission RBAC
**Time estimate:** 3–4 days (Depends on: Part 4)

**Concept to learn FIRST (the WHY):**
- **Stateless Auth + Dynamic RBAC:** JWTs prove who the user is (`sub`, `email`, `role` claims), while `PermissionService` caches fine-grained permission codes (`Employees.View`, `Payroll.Finalize`, `*`) per user/role in `IMemoryCache` so permission revocations take effect immediately without waiting for JWT expiry.
- **First-User-Admin Bootstrap & Defense-in-Depth:** Login endpoints need IP rate limiting against brute-force attacks, passwords use salted PBKDF2/key derivation (`PasswordHasher`), and every protected action declares `[RequirePermission("...")]`.

**Where it lives in this codebase:**
- [Permissions.cs](file:///D:/Enterprise_HRM/Application/Security/Permissions.cs), [RequirePermissionAttribute.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Attributes/RequirePermissionAttribute.cs)
- [AuthService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/AuthService.cs), [JwtService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/JwtService.cs), [PasswordHasher.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/PasswordHasher.cs), [PermissionService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Security/PermissionService.cs)
- [AuthController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/AuthController.cs), [UsersController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/UsersController.cs), [RolesController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/RolesController.cs)
- [RoleAdminService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Roles/RoleAdminService.cs), [UserAdminService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Users/UserAdminService.cs), [DbSeeder.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Seed/DbSeeder.cs)
- Frontend: [api.ts](file:///D:/Enterprise_HRM/frontend/src/lib/api.ts), [authStore.ts](file:///D:/Enterprise_HRM/frontend/src/store/authStore.ts), [usePermission.ts](file:///D:/Enterprise_HRM/frontend/src/hooks/usePermission.ts), [RouteGuards.tsx](file:///D:/Enterprise_HRM/frontend/src/components/auth/RouteGuards.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `AuthService.cs` (`RegisterAsync` first-user-becomes-Admin check, `LoginAsync` loading `UserRoles`).
- **Day 2:** Read `RequirePermissionAttribute.cs` and `PermissionService.cs`. Trace what happens when `Permissions.Wildcard` (`"*"`) is on the `Admin` role and when `RoleAdminService` invalidates the permission cache.
- **Day 3:** Read `Program.cs` lines 166–180 (`"login"` FixedWindowLimiter) and `frontend/src/lib/api.ts` (Axios request token interceptor + 401 redirect).

**SQL Exercise:**
Write a 3-way join SQL query (`Users` → `UserRoles` → `Roles` → `RolePermissions`) returning every distinct `PermissionCode` for a given `UserId`.

**Pass/Fail Self-Check:**
Suppose `RolesPage` grants `Payroll.Run` to `HR Manager`. How does `PermissionService` ensure already-logged-in HR Managers gain access without logging out?

**Common Mistakes:**
- Checking only `[Authorize]` without `[RequirePermission(...)]` (meaning any Employee could call admin endpoints).
- Returning password hashes or salt inside DTOs/Audit logs.

**Stretch Goal:**
Design refresh-token rotation using a `RefreshTokens` table with revocation-on-reuse detection.

---

## SESSION 2 — MASTER DATA & EMPLOYEE MODULE (Parts 6–10)

### PART 6 — Master Data Controllers Part 1 (Company, Department, Designation, Grade)
**Time estimate:** 3–4 days (Depends on: Part 5)

**Concept to learn FIRST (the WHY):**
- **Server-Side Pagination (`PagedQuery` + `ToPagedResultAsync`), FluentValidation & AutoMapper:** Returning all rows breaks on mobile connections and large datasets. `QueryableExtensions.ToPagedResultAsync` runs `CountAsync()` + `Skip/Take` in SQL, while FluentValidation (`ValidationFilter`) validates DTOs declaratively before controller actions execute.
- **Responsive UI Kit:** On screens `>= 768px`, lists render dense tables; below `768px` (`DataTable`), they collapse cleanly into mobile cards with full-width filters and bottom-fixed/centered modals.

**Where it lives in this codebase:**
- [QueryableExtensions.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/QueryableExtensions.cs), [ProfileMappings.cs](file:///D:/Enterprise_HRM/Application/Mappings/ProfileMappings.cs)
- [CompanyController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/CompanyController.cs), [DepartmentController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/DepartmentController.cs), [DesignationController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/DesignationController.cs), [GradeController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/GradeController.cs)
- [CompanyService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/CompanyService.cs), [DepartmentService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/DepartmentService.cs), [DesignationService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/DesignationService.cs), [GradeService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/GradeService.cs)
- Validators: [CreateCompanyValidator.cs](file:///D:/Enterprise_HRM/Application/Validators/CreateCompanyValidator.cs), [CreateDepartmentValidator.cs](file:///D:/Enterprise_HRM/Application/Validators/CreateDepartmentValidator.cs), [CreateDesignationValidator.cs](file:///D:/Enterprise_HRM/Application/Validators/CreateDesignationValidator.cs), [CreateGradeValidator.cs](file:///D:/Enterprise_HRM/Application/Validators/CreateGradeValidator.cs)
- Frontend UI Kit: [DataTable.tsx](file:///D:/Enterprise_HRM/frontend/src/components/ui/DataTable.tsx), [Pagination.tsx](file:///D:/Enterprise_HRM/frontend/src/components/ui/Pagination.tsx), [ui-kit.css](file:///D:/Enterprise_HRM/frontend/src/styles/ui-kit.css), [usePagedList.ts](file:///D:/Enterprise_HRM/frontend/src/hooks/usePagedList.ts)

**Day-by-Day Study Plan:**
- **Day 1:** Read `QueryableExtensions.cs` and `PagedQuery.cs`. Notice `PageSize` clamping (`1..100`) so clients cannot DOS the API with `pageSize=999999`.
- **Day 2:** Trace `DepartmentController` → `DepartmentService` → `CreateDepartmentValidator` → `ProfileMappings`.
- **Day 3:** Read `frontend/src/components/ui/DataTable.tsx`, `usePagedList.ts`, and `frontend/src/styles/ui-kit.css` (`@media (max-width: 768px)`).

**SQL Exercise:**
Write a SQL Server paginated query using `OFFSET (@Page - 1) * @PageSize ROWS FETCH NEXT @PageSize ROWS ONLY` together with `COUNT(*) OVER()` on `Departments`.

**Pass/Fail Self-Check:**
How does `DataTable.tsx` avoid horizontal page overflow on a 360px phone screen without hiding actions or data?

**Common Mistakes:**
- Doing `.ToListAsync()` before `.Skip().Take()` (paginating in C# memory instead of SQL).
- Leaving React state unbounded without debouncing search input (`useDebounce` in `usePagedList`).

**Stretch Goal:**
Add server-side column sorting (`sortBy`, `sortDesc`) cleanly to `DepartmentService` using a dictionary/switch expression instead of dynamic string interpolation.

---

### PART 7 — Master Data Controllers Part 2 (Shifts, Sections, Statuses, Locations, Holidays, Defaults)
**Time estimate:** 3–4 days (Depends on: Part 6)

**Concept to learn FIRST (the WHY):**
- **Configuration Over Code (`SystemDefaults`, `PublicHolidays`, `FiscalCalendars`):** EOBI rates, late-to-absent ratio (`Payroll.LateDaysPerAbsent`), weekend days (`Attendance.WeekendDays`), and gratuity formula live in `SystemDefaults` so HR/Admins tune policies at runtime without redeploying binaries.
- **Caching & Lookup Reuse:** Frontend `useLookups.ts` caches master dropdowns with TanStack Query (`staleTime: 5 min`), avoiding repetitive `/departments` and `/grades` calls across tabs.

**Where it lives in this codebase:**
- [SectionController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/SectionController.cs), [ShiftController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/ShiftController.cs), [EmployeeStatusController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/EmployeeStatusController.cs), [LocationsController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/LocationsController.cs), [GeoLocationsController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/GeoLocationsController.cs), [DepartmentLocationsController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/DepartmentLocationsController.cs)
- [PublicHolidaysController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/PublicHolidaysController.cs), [FiscalCalendarsController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/FiscalCalendarsController.cs), [LeaveTypesController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/LeaveTypesController.cs), [SystemDefaultsController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/SystemDefaultsController.cs), [SystemController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/SystemController.cs)
- Services: [LocationService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/MasterData/LocationService.cs), [PublicHolidayService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/MasterData/PublicHolidayService.cs), [FiscalCalendarService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/MasterData/FiscalCalendarService.cs), [LeaveTypeService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/MasterData/LeaveTypeService.cs), [SystemDefaultService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/MasterData/SystemDefaultService.cs), [SettingsService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Settings/SettingsService.cs)
- Frontend: [useLookups.ts](file:///D:/Enterprise_HRM/frontend/src/hooks/useLookups.ts), [SettingsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/settings/SettingsPage.tsx), [LocationsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/locations/LocationsPage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `SystemDefaultService.cs` and `SettingsService.cs` to see typed helper lookups (`GetIntAsync`, `GetDecimalAsync`, `GetBoolAsync`).
- **Day 2:** Read `PublicHolidayService.cs` and `FiscalCalendarService.cs`. Notice `IsRecurring` holidays (`Year`-agnostic matching) and only one active fiscal year rule.
- **Day 3:** Read `SettingsPage.tsx` and `useLookups.ts` in `frontend/src`. Notice TanStack Query invalidation after mutations.

**SQL Exercise:**
Write a SQL query checking whether `2026-08-14` is a public holiday accounting for both exact dates (`IsRecurring = 0`) and recurring annual dates (`IsRecurring = 1 AND MONTH(Date)=8 AND DAY(Date)=14`).

**Pass/Fail Self-Check:**
Why does `SystemDefaultService` return `409 Conflict` if an invalid key update is attempted or a duplicate fiscal calendar overlaps?

**Common Mistakes:**
- Hardcoding `"Saturday,Sunday"` weekends inside services instead of reading `Attendance.WeekendDays`.
- Forgetting to invalidate `['lookup', 'leaveTypes']` in React Query when adding a leave type on `SettingsPage`.

**Stretch Goal:**
Add `Cache-Control` / `IMemoryCache` invalidation on `SystemDefaults` updates so high-frequency payroll/attendance reads avoid DB roundtrips.

---

### PART 8 — Employee Core Module (Search, Code Strategy, CNIC Normalization, Photo, Login)
**Time estimate:** 4–5 days (Depends on: Parts 6, 7)

**Concept to learn FIRST (the WHY):**
- **Strategy Pattern for Code Generation:** Companies format employee codes differently (`EMP-0001` vs `EMP-2026-0001`). `IEmployeeCodeGenerator` + `EmployeeCodeGeneratorSelector` selects the strategy from `SystemDefaults["Employee.CodeFormat"]` backed by a DB sequence (`EmployeeCodeSeq`) to prevent race-condition duplicates.
- **Input Normalization & Soft-Delete Dedup:** Stripping hyphens from CNIC (`35202-1234567-1` → `3520212345671`) and querying `.IgnoreQueryFilters()` stops duplicate active or archived employees cleanly.

**Where it lives in this codebase:**
- [EmployeesController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/EmployeesController.cs)
- [EmployeeService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Employees/EmployeeService.cs), [EmployeeCodeGenerators.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Employees/EmployeeCodeGenerators.cs)
- [EmployeeDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Employees/EmployeeDtos.cs), [Part2Validators.cs](file:///D:/Enterprise_HRM/Application/Validators/Employees/Part2Validators.cs)
- Frontend: [EmployeesPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/employees/EmployeesPage.tsx), [EmployeeFormPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/employees/EmployeeFormPage.tsx), [useAuthImage.ts](file:///D:/Enterprise_HRM/frontend/src/hooks/useAuthImage.ts)

**Day-by-Day Study Plan:**
- **Day 1:** Read `EmployeeCodeGenerators.cs`. See how `SqlQueryRaw` / `NEXT VALUE FOR dbo.EmployeeCodeSeq` generates collision-free codes.
- **Day 2:** Read `EmployeeService.cs` (`GetPagedAsync`, `CreateAsync`, `UpdateAsync`, `DeleteAsync`, `CreateLoginAsync`). Note the check blocking deletion of employees who still have direct reports.
- **Day 3:** Read `frontend/src/hooks/useAuthImage.ts` and `EmployeeFormPage.tsx`. Understand why `<img src="/api/employees/1/photo">` fails with JWT auth (`<img>` doesn't send `Authorization: Bearer ...` headers — so `useAuthImage` fetches as a `Blob` via Axios!).

**SQL Exercise:**
Write a SQL query checking `SELECT NEXT VALUE FOR dbo.EmployeeCodeSeq` and explain why sequences outperform `MAX(EmployeeCode) + 1` under concurrent POST requests.

**Pass/Fail Self-Check:**
Why cannot an HTML `<img>` tag load a JWT-protected employee photo directly without `useAuthImage`?

**Common Mistakes:**
- Comparing un-normalized CNIC strings with vs without dashes (`-`).
- Leaving object URLs (`URL.createObjectURL`) unrevoked in `useEffect` cleanup, causing browser memory leaks.

**Stretch Goal:**
Add image resizing/format normalization (`WebP`/`JPEG` max 512x512) during photo upload to reduce storage footprint.

---

### PART 9 — Employee Documents, Salary Increments & References
**Time estimate:** 3 days (Depends on: Part 8)

**Concept to learn FIRST (the WHY):**
- **File Storage Strategy + Path Traversal Guard:** Never store binary uploads in SQL Server `VARBINARY(MAX)` or trust user filenames (`../../appsettings.json`). `IFileStorageService` (`LocalFileStorageService` locally, `AzureBlobStorageService` ready for cloud) isolates storage and sanitizes paths with `Path.GetFullPath` prefix checks (`StartsWith`).
- **Append-Only Salary Increments:** Overwriting `Employee.BasicSalary` loses audit history. Recording `SalaryIncrement` rows (`PreviousSalary`, `NewSalary`, `IncrementAmount`, `EffectiveDate`) inside a transaction keeps a provable raise timeline.

**Where it lives in this codebase:**
- [FileStorageServices.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Storage/FileStorageServices.cs)
- [Part9Services.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Employees/Part9Services.cs), [Part9Dtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Employees/Part9Dtos.cs)
- [EmployeeDocumentsController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/EmployeeDocumentsController.cs), [EmployeeSalaryController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/EmployeeSalaryController.cs), [EmployeeReferencesController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/EmployeeReferencesController.cs)
- Frontend: [EmployeeProfilePage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/employees/EmployeeProfilePage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `FileStorageServices.cs`. Trace how `LocalFileStorageService.ResolveSafePath` rejects `..` path traversal and enforces extension/size validation in `Part9Services.cs`.
- **Day 2:** Read `SalaryIncrementService` in `Part9Services.cs`. See how `CreateIncrementAsync` writes an increment row AND updates `Employee.BasicSalary` atomically.
- **Day 3:** Read `EmployeeProfilePage.tsx` tabs (`Overview`, `Documents`, `Salary`, `References`, `Hierarchy`, `Payroll Overrides`).

**SQL Exercise:**
Write a window-function query (`LAG(NewBasicSalary) OVER (PARTITION BY EmployeeId ORDER BY EffectiveDate)`) over `SalaryIncrements` to compute the percentage raise for every increment.

**Pass/Fail Self-Check:**
In `Program.cs`, how do you switch from local disk uploads to Azure Blob Storage without modifying `EmployeeDocumentService`?

**Common Mistakes:**
- Serving uploaded files statically via `app.UseStaticFiles()` instead of streaming them behind `[RequirePermission]` authorization.

**Stretch Goal:**
Add a scheduled check or dashboard alert for documents whose `ExpiryDate` (e.g., CNIC or contract) is within 30 days.

---

### PART 10 — Hierarchy, Recursive CTEs, BFS & Approval Privileges
**Time estimate:** 2–3 days (Depends on: Part 9)

**Concept to learn FIRST (the WHY):**
- **Trees in Relational Databases:** Walking an unknown depth org chart in a `while` loop runs $N$ queries (`SELECT ... WHERE Id = @MgrId` per level). A SQL Server **Recursive CTE** fetches the entire upward manager chain or downward tree in one roundtrip, and **Breadth-First Search (BFS)** via `Queue<int>` + visited `HashSet<int>` prevents cycles in memory when verifying hierarchy permissions or detecting manager loops.

**Where it lives in this codebase:**
- [HierarchyService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Hierarchy/HierarchyService.cs), [HierarchyDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Hierarchy/HierarchyDtos.cs)
- [HierarchyController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/HierarchyController.cs)
- Frontend: [OrgChartPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/hierarchy/OrgChartPage.tsx), plus Hierarchy tab in [EmployeeProfilePage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/employees/EmployeeProfilePage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `HierarchyService.cs`. Trace `GetOrgChartAsync`, `GetManagersAsync` (upward CTE), and `GetAllReportsAsync` (BFS using `Queue<int>` and `HashSet<int>`).
- **Day 2:** Trace `AssignManagerAsync` and `BulkAssignManagerAsync` cycle detection (`A -> B -> C -> A` throws `ValidationException`).
- **Day 3:** Trace `CanApproveAsync` (combining `HierarchyPrivilege` scopes with manager-chain authorization) and view how `OrgChartPage.tsx` renders collapsible nodes cleanly on mobile & desktop.

**SQL Exercise:**
Write a SQL Server recursive CTE starting at `@EmployeeId` walking up `ReportingManagerId` until `IS NULL`, including a `Depth` column and `OPTION (MAXRECURSION 50)` guard.

**Pass/Fail Self-Check:**
Why does `HierarchyService` maintain a `visited` `HashSet<int>` even though cycle validation runs on manager updates?

**Common Mistakes:**
- Allowing `employee.ReportingManagerId = employee.Id` (self-cycle) or corrupting graphs during bulk assign.

**Stretch Goal:**
Add a search filter on `OrgChartPage.tsx` that automatically expands ancestor branches to highlight matching nodes.

---

## SESSION 3 — ATTENDANCE, LEAVE, LOANS & ADVANCES (Parts 11–14)

### PART 11 — Attendance Module Core & Pure Attendance Calculator
**Time estimate:** 3–4 days (Depends on: Parts 7, 10)

**Concept to learn FIRST (the WHY):**
- **Functional Core / Imperative Shell:** Isolating clock-in/out math (`AttendanceCalculator`) as a pure, static C# function taking DTO inputs (`ShiftWindow`, `TimeIn`, `TimeOut`, `IsHoliday`, `IsWeekOff`) and returning `AttendanceCalculationResult` (`Present`, `Late`, `HalfDay`, `Absent`, `Holiday`, `WeekOff`, `WorkHours`, `OtHours`, `LateMinutes`) means you can unit-test overnight night-shifts (`22:00` → `06:00`), grace periods, and half-day cutoffs in microseconds with zero database setup.

**Where it lives in this codebase:**
- [AttendanceCalculator.cs](file:///D:/Enterprise_HRM/Application/Calculators/AttendanceCalculator.cs)
- [AttendanceService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Attendance/AttendanceService.cs), [WorkCalendarService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Attendance/WorkCalendarService.cs)
- [AttendanceDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Attendance/AttendanceDtos.cs)
- [AttendanceController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/AttendanceController.cs)
- Tests: [AttendanceCalculatorTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Calculators/AttendanceCalculatorTests.cs)
- Frontend: [AttendancePage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/attendance/AttendancePage.tsx), [AttendanceCalendarView.tsx](file:///D:/Enterprise_HRM/frontend/src/components/attendance/AttendanceCalendarView.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `AttendanceCalculator.cs` completely. Trace how overnight shifts adjust `TimeOut < TimeIn` by adding 24 hours.
- **Day 2:** Read `AttendanceCalculatorTests.cs` and add a new test `[Fact]` covering exact grace-minute boundaries.
- **Day 3:** Read `AttendanceService.cs` (`MarkSingleAsync`, `MarkBulkAsync`, `GetEmployeeCalendarAsync`, `GetMonthlySummaryAsync`) and `AttendanceCalendarView.tsx` (CSS 7-column grid on desktop collapsing to day cards `< 768px`).

**SQL Exercise:**
Write a `GROUP BY EmployeeId` SQL query over `Attendances` for `@Year`/`@Month` counting `Present`, `Late`, `HalfDay`, `Absent`, and summing `OtHours`.

**Pass/Fail Self-Check:**
If a shift runs `22:00` to `06:00` (`IsOvernight = true`) and an employee punches in at `22:10` and out at `06:30`, how does `AttendanceCalculator` compute positive work hours?

**Common Mistakes:**
- Comparing `TimeSpan` values directly without handling midnight rollover (`+ 1 day`).

**Stretch Goal:**
Add geo-fence coordinate validation (`GeoLocation` distance via Haversine formula) to self check-in.

---

### PART 12 — Biometric Parsers (Strategy/Factory), Ramzan Schedules & Rosters
**Time estimate:** 3–4 days (Depends on: Part 11)

**Concept to learn FIRST (the WHY):**
- **Strategy + Factory Pattern for Device Feeds:** Real biometric terminals export incompatible formats (generic CSV vs ZKTeco Excel spreadsheets). Implementing `IBiometricParser` (`GenericCsvParser`, `ZKTecoExcelParser` using EPPlus) behind `BiometricParserFactory` lets new hardware formats plug in without modifying `AttendanceService`.
- **`HashSet` Deduplication & Bulk Upsert:** Loading existing attendance dates for the uploaded employees into memory (`Dictionary` / `HashSet`) before looping turns 5,000 uploaded rows from 5,000 DB roundtrips into 2 queries.
- **Shift Precedence Resolution:** `Roster` override (day-specific) → `RamzanShift` map (when `RamzanSetting` spans the date) → default `Employee.ShiftId` → company `SystemDefault` shift.

**Where it lives in this codebase:**
- [BiometricParsers.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Attendance/BiometricParsers.cs), [RamzanAndRosterServices.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Attendance/RamzanAndRosterServices.cs)
- [RosterScheduleGenerator.cs](file:///D:/Enterprise_HRM/Application/Calculators/RosterScheduleGenerator.cs), [RosterDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Attendance/RosterDtos.cs)
- [RamzanAndRosterControllers.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/RamzanAndRosterControllers.cs)
- Tests: [RosterScheduleGeneratorTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Calculators/RosterScheduleGeneratorTests.cs)
- Frontend: [AttendanceSetupPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/attendance/AttendanceSetupPage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `BiometricParsers.cs` (`GenericCsvParser`, `ZKTecoExcelParser`, `BiometricParserFactory`). See how invalid rows are collected into `BiometricRowErrorDto` instead of crashing the whole upload.
- **Day 2:** Read `WorkCalendarService.cs` and `RamzanAndRosterServices.cs` to trace effective-shift precedence during Ramzan.
- **Day 3:** Read `RosterScheduleGenerator.cs` and `RosterScheduleGeneratorTests.cs`.

**SQL Exercise:**
Write a SQL query returning effective shift assignments on `@TargetDate` for every active employee combining `Rosters` (`LEFT JOIN`) and `Employees.ShiftId`.

**Pass/Fail Self-Check:**
Why does `BiometricParsers` group multiple raw punches per employee per day (`Min(PunchTime)` as TimeIn, `Max(PunchTime)` as TimeOut)? What happens if a worker punches only once?

**Common Mistakes:**
- Uploading biometric CSV files in a loop doing 1 `FirstOrDefaultAsync` query per line (`O(N)` DB calls).

**Stretch Goal:**
Add a third `IBiometricParser` implementation supporting JSON webhook payloads from cloud timeclocks.

---

### PART 13 — Leave Module Full Workflow, Business Days & Idempotent Carry-Forward
**Time estimate:** 3–4 days (Depends on: Parts 7, 10, 12)

**Concept to learn FIRST (the WHY):**
- **Business-Day Counting:** Applying `Mon–Mon` across a weekend or Eid holiday must deduct only working days (`BusinessDayCalculator`).
- **Concurrency & Idempotency:** Two operations matter deeply: preventing overlapping leave requests for the same date range, and making year-end leave carry-forward **idempotent** (`LeaveForward` records `FromYear -> ToYear` so running carry-forward twice for `2026 -> 2027` never doubles balances).
- **Attendance Sync:** Approving a leave converts any prior `Absent` attendance rows in that window into `Leave` inside the same unit-of-work save.

**Where it lives in this codebase:**
- [BusinessDayCalculator.cs](file:///D:/Enterprise_HRM/Application/Calculators/BusinessDayCalculator.cs)
- [LeaveServices.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Leave/LeaveServices.cs), [LeaveDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Leave/LeaveDtos.cs), [Part3Validators.cs](file:///D:/Enterprise_HRM/Application/Validators/Part3Validators.cs)
- [LeaveControllers.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/LeaveControllers.cs)
- Tests: [BusinessDayCalculatorTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Calculators/BusinessDayCalculatorTests.cs)
- Frontend: [LeavesPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/leaves/LeavesPage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `BusinessDayCalculator.cs` and `BusinessDayCalculatorTests.cs` (weekends + public holidays + half-day support).
- **Day 2:** Read `LeaveService` in `LeaveServices.cs`: trace `ApplyAsync` (`Remaining` balance formula = `AnnualQuota + CarriedForward - Used - Pending - Encashed`), `ApproveAsync` (`CanApproveAsync` check + `Absent -> Leave` conversion + `Notification`), and `RunCarryForwardAsync` (`FromYear -> ToYear` cap by `MaxCarryForwardDays`).
- **Day 3:** Read `LeavesPage.tsx` (My Leaves, Team Approvals, Grade Quotas, Carry Forward & Encashment tabs).

**SQL Exercise:**
Write a SQL query checking leave overlap between `@StartDate`..`@EndDate` and existing `Pending`/`Approved` rows in `EmployeeLeaves` using standard interval intersection (`StartDate <= @EndDate AND EndDate >= @StartDate`).

**Pass/Fail Self-Check:**
Why does balance availability check subtract both `Used` AND `Pending` days?

**Common Mistakes:**
- Allowing `ApproveAsync` without checking `HierarchyService.CanApproveAsync` (self-approval bug).

**Stretch Goal:**
Add pro-rata annual leave entitlement calculation for mid-year joiners in `GetBalanceAsync`.

---

### PART 14 — Loan & Advance Modules, Rounding Remainder & Automated CI Tests
**Time estimate:** 3 days (Depends on: Part 13)

**Concept to learn FIRST (the WHY):**
- **Exact Financial Rounding:** Splitting a `10,000` PKR loan across `3` installments produces `3333.33 + 3333.33 + 3333.33 = 9999.99` (`0.01` lost!). `InstallmentScheduleGenerator` floors or rounds earlier installments to 2 decimals and places the **exact remainder** (`Total - Sum(Earlier)`) onto the final installment so `Sum(Installments) == LoanAmount` down to the paisa.
- **Eligibility Rules (`AdvanceRule`, `GradeAdvance`):** Salary advances verify minimum service tenure (`minServiceMonths`), grade percentage cap (`maxPercentOfBasic`), and prevent exceeding monthly repayable capacity.

**Where it lives in this codebase:**
- [InstallmentScheduleGenerator.cs](file:///D:/Enterprise_HRM/Application/Calculators/InstallmentScheduleGenerator.cs)
- [LoanAndAdvanceServices.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Loans/LoanAndAdvanceServices.cs), [LoanAdvanceDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Loans/LoanAdvanceDtos.cs)
- [LoanAndAdvanceControllers.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/LoanAndAdvanceControllers.cs)
- Tests: [InstallmentScheduleGeneratorTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Calculators/InstallmentScheduleGeneratorTests.cs)
- Frontend: [LoansPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/loans/LoansPage.tsx), [AdvancesPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/advances/AdvancesPage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `InstallmentScheduleGenerator.cs` and `InstallmentScheduleGeneratorTests.cs`. Notice the final installment remainder assertion.
- **Day 2:** Read `LoanService` (`PayInstallmentAsync`, `EarlyCloseAsync` waiving remaining unpaid installments) and `AdvanceService` (`RequestAsync` checking tenure and grade cap).
- **Day 3:** Read `LoansPage.tsx` (Schedule preview modal) and `AdvancesPage.tsx`. Run `dotnet test HRPayroll.sln`.

**SQL Exercise:**
Write a query validating loan integrity: return any row in `Loans` where `SUM(LoanInstallments.Amount) <> Loans.LoanAmount`. (A clean system always returns `0` rows!)

**Pass/Fail Self-Check:**
When `LoanService.EarlyCloseAsync` runs, why are remaining installments marked `IsWaived = true` rather than deleted?

**Common Mistakes:**
- Using `Math.Round` per installment without adjusting the last installment for rounding drift.

**Stretch Goal:**
Add a loan repayment pause/deferment endpoint that shifts unpaid installment `DueDate` values forward by one month.

---

## SESSION 4 — PAYROLL ENGINE & SETTLEMENTS (Parts 15–18)

### PART 15 — Payroll Setup & Salary Structure Resolver (`Month > Employee > Grade`)
**Time estimate:** 3–4 days (Depends on: Part 14)

**Concept to learn FIRST (the WHY):**
- **3-Tier Precedence Resolution:** Every company defines standard allowances, deductions, provident/welfare funds, and overtime multipliers per `Grade` (`GradeAllowance`, `GradeDeduction`, `GradeFund`). Yet exceptions always exist (`John gets a higher transport override`). `SalaryStructureResolver` is a pure function resolving exact precedence: **Month one-off additions** + **(Employee override ?? Grade default)**.

**Where it lives in this codebase:**
- [SalaryStructureResolver.cs](file:///D:/Enterprise_HRM/Application/Payroll/SalaryStructureResolver.cs)
- [PayrollSetupServices.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Payroll/PayrollSetupServices.cs), [PayrollSetupDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Payroll/PayrollSetupDtos.cs)
- [PayrollSetupControllers.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/PayrollSetupControllers.cs)
- Tests: [SalaryStructureResolverTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Payroll/SalaryStructureResolverTests.cs)
- Frontend: [PayrollSetupPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/payroll/PayrollSetupPage.tsx), [payrollApi.ts](file:///D:/Enterprise_HRM/frontend/src/services/payrollApi.ts)

**Day-by-Day Study Plan:**
- **Day 1:** Read `SalaryStructureResolver.cs`. Pay close attention to what happens when an `EmployeeAllowance` override equals `0` (`0` intentionally zeroes out a grade allowance; it does NOT fall back to the grade amount!).
- **Day 2:** Read `PayrollSetupServices.cs` and `PayrollSetupControllers.cs`.
- **Day 3:** Read `SalaryStructureResolverTests.cs` and `PayrollSetupPage.tsx` tabs (`Allowances`, `Deductions`, `Funds`, `Overtime Rules`, `Grade Mapping`).

**SQL Exercise:**
Write a `LEFT JOIN` query merging `GradeAllowances` (`WHERE GradeId = @G`) and `EmployeeAllowances` (`WHERE EmployeeId = @E`), using `COALESCE(ea.Amount, ga.Amount)` to compute effective allowances.

**Pass/Fail Self-Check:**
Why does an explicit `0` in `EmployeeAllowance` override a `5000` `GradeAllowance` instead of falling back to `5000`?

**Common Mistakes:**
- Using `overrideAmount > 0 ? overrideAmount : gradeAmount` (breaking the ability to exempt a specific employee from a grade allowance/deduction).

**Stretch Goal:**
Extend `GradeFund` preview with effective-from date ranges so upcoming contribution hikes can be scheduled ahead of time.

---

### PART 16 — Employee Overrides & Month Additions
**Time estimate:** 3 days (Depends on: Part 15)

**Concept to learn FIRST (the WHY):**
- **Permanent Overrides vs One-Off Month Adjustments:** Changing an employee's `EmployeeAllowance` applies to every future payroll run (`Upsert` + `Delete` revert-to-grade-default), while a bonus (`MonthAllowance`), penalty (`MonthDeduction`), or voluntary contribution (`MonthFund`) belongs strictly to one `(Year, Month)`. Keeping them separate prevents last December's festival bonus from re-paying in January!

**Where it lives in this codebase:**
- [SalaryStructureService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Payroll/SalaryStructureService.cs)
- [SalaryStructureControllers.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/SalaryStructureControllers.cs)
- Entities: [EmployeeAllowance.cs](file:///D:/Enterprise_HRM/Domain/Entities/EmployeeAllowance.cs), [MonthAllowance.cs](file:///D:/Enterprise_HRM/Domain/Entities/MonthAllowance.cs), [EmployeeDeduction.cs](file:///D:/Enterprise_HRM/Domain/Entities/EmployeeDeduction.cs), [MonthDeduction.cs](file:///D:/Enterprise_HRM/Domain/Entities/MonthDeduction.cs), [EmployeeFund.cs](file:///D:/Enterprise_HRM/Domain/Entities/EmployeeFund.cs), [MonthFund.cs](file:///D:/Enterprise_HRM/Domain/Entities/MonthFund.cs)
- Frontend: `SalaryStructure` section inside [EmployeeProfilePage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/employees/EmployeeProfilePage.tsx) and Month Additions tab inside [PayrollSetupPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/payroll/PayrollSetupPage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `SalaryStructureService.cs` and `SalaryStructureControllers.cs` (`UpsertAllowanceOverride`, `DeleteAllowanceOverride` revert-to-default, `GetSalaryStructureAsync`).
- **Day 2:** Trace `MonthAllowancesController` / `MonthDeductionsController` / `MonthFundsController` inside `SalaryStructureControllers.cs`.
- **Day 3:** Inspect `EmployeeProfilePage.tsx` where `"Customized"` badges appear on overridden items and reverting deletes the override row cleanly.

**SQL Exercise:**
Write a SQL query listing all active employees who currently have at least one active override (`EmployeeAllowances`, `EmployeeDeductions`, or `EmployeeFunds`).

**Pass/Fail Self-Check:**
How does deleting an `EmployeeAllowance` row automatically revert an employee back to their Grade's allowance amount?

**Common Mistakes:**
- Deleting month additions after payroll finalizes instead of keeping them as audit evidence for `(Year, Month)`.

**Stretch Goal:**
Add bulk CSV upload for monthly bonuses (`MonthAllowances`) reusing the same validation pattern from `EmployeeImportExportService`.

---

### PART 17 — Payroll Calculation Engine (13-Step Chain of Responsibility + Batch Loader)
**Time estimate:** 4–5 days (Depends on: Parts 15, 16)

**Concept to learn FIRST (the WHY):**
- **Chain of Responsibility (`IPayrollHandler`):** Real payroll calculation has strict ordering dependencies: you cannot compute percentage-of-gross funds or taxes before overtime, absent deductions, and allowances resolve `GrossSalary`; and you cannot clamp net pay before loan/advance deductions are subtracted. Splitting the calculation into 13 single-purpose steps (`BasicSalaryHandler` → ... → `NetClampingHandler`) keeps each rule tiny, auditable, and testable.
- **Avoid N+1 Queries + Thread-Safe Parallelism:** `PayrollInputLoader` fetches attendance, leaves, loans, advances, overrides, and defaults for *all* active employees in ~12 batch queries. Then `Parallel.ForEachAsync` evaluates pure `PayrollCalculator` across CPU cores safely using `ConcurrentBag<PayrollContext>` (no shared `DbContext` touched on worker threads!).

**Where it lives in this codebase:**
- [IPayrollHandler.cs](file:///D:/Enterprise_HRM/Application/Payroll/IPayrollHandler.cs), [PayrollContext.cs](file:///D:/Enterprise_HRM/Application/Payroll/PayrollContext.cs), [PayrollCalculator.cs](file:///D:/Enterprise_HRM/Application/Payroll/PayrollCalculator.cs)
- [PayrollHandlers.cs](file:///D:/Enterprise_HRM/Application/Payroll/Handlers/PayrollHandlers.cs)
- [PayrollInputLoader.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Payroll/PayrollInputLoader.cs)
- Tests: [PayrollCalculatorTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Payroll/PayrollCalculatorTests.cs)

**Day-by-Day Study Plan:**
- **Day 1:** Read `PayrollContext.cs` and `PayrollCalculator.cs`. Trace the order in which the 13 handlers are chained.
- **Day 2:** Read all 13 handler classes in `PayrollHandlers.cs`: Basic, Allowances, Overtime (`MinOTHours`/`MaxOTHours` + `Multiplier`), ProRata/Attendance Deduction (`LateDaysPerAbsent`), Unpaid Leave, Gross, Funds (`EOBI` capped by `MinimumWage`, `SESSI`, PF/Welfare), Deductions, Loans, Advances, Net Calculation, Clamping (`AllowNegativeNet`).
- **Day 3:** Read `PayrollInputLoader.cs` to verify how zero N+1 DB calls occur inside the calculation loop.
- **Day 4:** Read `PayrollCalculatorTests.cs` (`Payroll` test cases for negative-net clamping, pro-rata mid-month joining, OT clamping, EOBI wage cap) and add a custom edge-case test.

**SQL Exercise:**
Write a query summarizing `SUM(BasicSalary)`, `SUM(GrossSalary)`, `SUM(AllDeductionsTotal)`, and `SUM(NetSalary)` for a given `PayrollRunId` and verify `Gross - AllDeductions = Net` (excluding clamped-to-zero slips).

**Pass/Fail Self-Check:**
Why would calling `_db.Attendances` inside `AttendanceDeductionHandler` fail catastrophically when `PayrollRunService` runs `Parallel.ForEachAsync`?

**Common Mistakes:**
- Passing an EF `DbContext` instance across `Parallel.ForEachAsync` worker threads (`InvalidOperationException: A second operation was started on this context instance`).
- Computing EOBI (`EmployeeRate` / `EmployerRate`) on raw `BasicSalary` exceeding `EOBI.MinimumWage` cap without capping at `MinimumWage`.

**Stretch Goal:**
Add a 14th handler in `PayrollHandlers.cs` implementing progressive annual income tax slabs (`WithholdingTaxHandler`) before `NetSalaryHandler`.

---

### PART 18 — Payroll Run, QuestPDF Payslips, Bulk ZIP & Final Settlement
**Time estimate:** 4–5 days (Depends on: Part 17)

**Concept to learn FIRST (the WHY):**
- **Two-Stage Lifecycle (`Provisional` → `Final`):** HR & Finance must inspect provisional calculations, tweak overrides/attendance if needed, delete/re-run provisional drafts freely, and then **Finalize** inside an ACID database transaction (`BeginTransactionAsync`) that atomically marks `LoanInstallments.IsPaid = true`, closes paid-off `Loans`, marks `Advances.IsRecovered = true` / `Recovered`, links `LeaveEncashes`, and dispatches employee payslip `Notifications`. Finalized runs are immutable!
- **QuestPDF & In-Memory `ZipArchive`:** Generating individual payslip PDFs and streaming all slips for a 200-employee run as one `.zip` download without temp files on disk.
- **Full & Final Settlement:** Combines earned days of final month + leave encashment + tenure gratuity (`GratuityCalculator`) minus outstanding loans and advances.

**Where it lives in this codebase:**
- [PayrollRunService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Payroll/PayrollRunService.cs), [PayslipService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Payroll/PayslipService.cs), [QuestPdfService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Payroll/QuestPdfService.cs)
- [SettlementCalculator.cs](file:///D:/Enterprise_HRM/Application/Payroll/SettlementCalculator.cs), [SettlementService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Payroll/SettlementService.cs)
- [PayrollRunDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Payroll/PayrollRunDtos.cs), [SettlementDtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/Payroll/SettlementDtos.cs)
- [PayrollRunsAndPayslipsControllers.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/PayrollRunsAndPayslipsControllers.cs)
- Tests: [SettlementCalculatorTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Payroll/SettlementCalculatorTests.cs)
- Frontend: [PayrollPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/payroll/PayrollPage.tsx), [PayrollRunDetailPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/payroll/PayrollRunDetailPage.tsx), [PayslipModal.tsx](file:///D:/Enterprise_HRM/frontend/src/components/payroll/PayslipModal.tsx), [MyPayslipsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/payroll/MyPayslipsPage.tsx), [SettlementsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/settlements/SettlementsPage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `PayrollRunService.cs` (`CreateRunAsync` uniqueness + `Parallel.ForEachAsync`, `FinalizeRunAsync` inside `BeginTransactionAsync`, `DeleteRunAsync` blocking `Final` runs).
- **Day 2:** Read `QuestPdfService.cs` and `PayslipService.cs` (`DownloadRunZipAsync` using `ZipArchive`). Notice license initialization in `Program.cs` line 41.
- **Day 3:** Read `SettlementCalculator.cs`, `SettlementService.cs`, and `SettlementCalculatorTests.cs`.
- **Day 4:** Trace `PayrollPage.tsx` (what-if simulator + run creation), `PayrollRunDetailPage.tsx` (ZIP download + PayslipModal), and `MyPayslipsPage.tsx`.

**SQL Exercise:**
Write a transaction script (`BEGIN TRAN ... ROLLBACK/COMMIT`) verifying how `PayrollRunService.FinalizeRunAsync` prevents partial updates if marking an `Advance` as `Recovered` fails partway through.

**Pass/Fail Self-Check:**
Why does `PayslipService.GetMyPayslipsAsync` filter strictly to `PayrollRunStatus.Final` instead of showing `Provisional` runs?

**Common Mistakes:**
- Allowing `DeleteRunAsync` on a `Final` run after loans/advances were already marked recovered.
- Reusing a closed `MemoryStream` after `ZipArchive` disposes (`new MemoryStream` + `leaveOpen: true` + `ToArray()` fixes this).

**Stretch Goal:**
Add a bank-account IBAN validation summary warning banner in `PayrollRunDetailPage.tsx` when active employees in a run are missing bank details.

---

## SESSION 5 — REPORTS, AUDIT, DASHBOARD, SEEDING & DEPLOYMENT (Parts 19–20)

### PART 19 — Reports Module (`GROUPING SETS`, `IMemoryCache`, CSV/Excel/PDF Exports)
**Time estimate:** 4–5 days (Depends on: Part 18)

**Concept to learn FIRST (the WHY):**
- **Unified Report Architecture:** Rather than writing 13 separate export pipelines, every report builds one normalized `ReportTable` (columns + typed cells `Text`/`Number`/`Money`/`Date` + optional `Totals` row), which drives:
  1. Server-paged JSON previews (`Page`, `PageSize <= 100`)
  2. RFC 4180 CSV with UTF-8 BOM + **CSV formula-injection neutralization** (`CsvReportWriter` prefixing `=`, `+`, `-`, `@` cells!)
  3. Styled EPPlus Excel workbooks + QuestPDF landscape/portrait reports (`ReportExporter`)
- **Performance & Safety:** `MaxReportRows = 10_000` caps synchronous exports, `IMemoryCache` caches heavy historical reports for 5 minutes (keeping `attendance-daily` live/uncached), and SQL Server `GROUPING SETS` (`salary-department`) computes per-department subtotals plus the Grand Total in one table scan.

**Where it lives in this codebase:**
- [ReportModels.cs](file:///D:/Enterprise_HRM/Application/Reports/ReportModels.cs), [CsvReportWriter.cs](file:///D:/Enterprise_HRM/Application/Reports/CsvReportWriter.cs), [AttendanceRegisterBuilder.cs](file:///D:/Enterprise_HRM/Application/Reports/AttendanceRegisterBuilder.cs)
- [ReportService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Reports/ReportService.cs), [ReportExporter.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Reports/ReportExporter.cs), [PdfComponents.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Pdf/PdfComponents.cs)
- [ReportsController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/ReportsController.cs)
- Tests: [CsvReportWriterTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Reports/CsvReportWriterTests.cs), [AttendanceRegisterBuilderTests.cs](file:///D:/Enterprise_HRM/Tests/HRPayroll.Tests/Reports/AttendanceRegisterBuilderTests.cs)
- Frontend: [ReportsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/reports/ReportsPage.tsx), [reportApi.ts](file:///D:/Enterprise_HRM/frontend/src/services/reportApi.ts)

**Day-by-Day Study Plan:**
- **Day 1:** Read `ReportModels.cs` and `ReportService.cs` lines 34–85 (`Definitions` catalog + per-report permission filtering) and the `GROUPING SETS` query in `BuildDepartmentSalaryAsync`.
- **Day 2:** Read `CsvReportWriter.cs` and `CsvReportWriterTests.cs` (verify CSV injection guard + UTF-8 BOM for Excel). Read `AttendanceRegisterBuilder.cs`.
- **Day 3:** Read `ReportExporter.cs` (EPPlus `AutoFitColumns`, Money formatting `#,##0.00`, QuestPDF shared `PdfComponents.ComposeCompanyHeader`).
- **Day 4:** Read `ReportsPage.tsx` (dynamic parameter controls driven by `def.params`, paged `DataTable` with `mobileCard`, totals banner, CSV/Excel/PDF buttons).

**SQL Exercise:**
Write a T-SQL query using `GROUP BY GROUPING SETS ((d.Name), ())` over `PayRollDetails JOIN Employees JOIN Departments` with `GROUPING(d.Name) AS IsGrandTotal` to produce both department subtotals and the grand total row in one pass.

**Pass/Fail Self-Check:**
Why does `CsvReportWriter` neutralize leading `=`, `+`, `-`, `@` characters in text cells, and why should negative numbers like `-1250.00` in a `Money` cell NOT be prefixed with `'`?

**Common Mistakes:**
- Caching `attendance-daily` for 5 minutes (causing freshly punched employees to appear absent during check-in hours).
- Exporting raw EF entities without `.AsNoTracking()` and row limits (`OutOfMemoryException`).

**Stretch Goal:**
Move large `> 10,000` row reports to an async background export queue writing `.xlsx` files to `IFileStorageService` and notifying the user when ready.

---

### PART 20 — Audit Viewer, Notifications, Live Dashboard, Search, Bulk Excel & Sample Seed
**Time estimate:** 4–5 days (Depends on: Part 19)

**Concept to learn FIRST (the WHY):**
- **Single-Roundtrip Dashboard KPIs:** Issuing 9 separate `COUNT(*)`/`SUM(*)` queries delays dashboard paints. `DashboardService` consolidates KPI counts (`activeEmployees`, `presentToday`, `lateToday`, `onLeaveToday`, `pendingLeaves`, `pendingAdvances`, `loansOutstanding`, `newHiresThisMonth`, `lastPayrollNet`) into a single SQL query via `_db.Database.SqlQuery<DashboardSummaryRow>(...)`, paired with 3 lightweight CSS-only charts (`Charts.tsx` — zero bloated chart bundle weight!).
- **All-or-Nothing Bulk Excel Import:** `EmployeeImportExportService` validates every row (`IValidator<CreateEmployeeDto>`, case-insensitive lookup mapping, normalized CNIC dedup both in-file and against `.IgnoreQueryFilters()`) during `dryRun=true` and only inserts inside `BeginTransactionAsync()` on commit if `errors.Count == 0`.
- **Modern UX Polish:** `CommandPalette.tsx` (`Ctrl/Cmd+K` debounced global search across employees + pages), `NotificationBell.tsx` (60s polling + unread count badge + batch `ExecuteUpdateAsync`), `SampleDataSeeder` (deterministic `new Random(42)` demo dataset guarded by Development env), and lazy route code-splitting (`React.lazy` in `App.tsx`).

**Where it lives in this codebase:**
- [Phase5Dtos.cs](file:///D:/Enterprise_HRM/Application/DTOs/System/Phase5Dtos.cs), [IPart5Services.cs](file:///D:/Enterprise_HRM/Application/Interfaces/IPart5Services.cs)
- [SystemFeaturesServices.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/System/SystemFeaturesServices.cs), [NotificationService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Notifications/NotificationService.cs)
- [EmployeeImportExportService.cs](file:///D:/Enterprise_HRM/Infrastructure/Services/Employees/EmployeeImportExportService.cs), [SampleDataSeeder.cs](file:///D:/Enterprise_HRM/Infrastructure/Persistence/Seed/SampleDataSeeder.cs)
- Controllers: [SystemFeaturesControllers.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/SystemFeaturesControllers.cs), [EmployeeImportExportController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/EmployeeImportExportController.cs), [SystemController.cs](file:///D:/Enterprise_HRM/EnterpriseHRM/Controllers/SystemController.cs)
- Frontend: [App.tsx](file:///D:/Enterprise_HRM/frontend/src/App.tsx), [AppLayout.tsx](file:///D:/Enterprise_HRM/frontend/src/components/layout/AppLayout.tsx), [CommandPalette.tsx](file:///D:/Enterprise_HRM/frontend/src/components/layout/CommandPalette.tsx), [NotificationBell.tsx](file:///D:/Enterprise_HRM/frontend/src/components/layout/NotificationBell.tsx), [Charts.tsx](file:///D:/Enterprise_HRM/frontend/src/components/ui/Charts.tsx)
- Pages: [DashboardPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/dashboard/DashboardPage.tsx), [AuditLogsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/audit/AuditLogsPage.tsx), [NotificationsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/notifications/NotificationsPage.tsx), [EmployeesPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/employees/EmployeesPage.tsx), [SettingsPage.tsx](file:///D:/Enterprise_HRM/frontend/src/pages/settings/SettingsPage.tsx)

**Day-by-Day Study Plan:**
- **Day 1:** Read `DashboardService.GetSummaryAsync` and `NotificationCenterService` (`ExecuteUpdateAsync` mark-all-read) in `SystemFeaturesServices.cs`. Read `SystemController.cs` health checks (`storageWritable`, DB check returning `503`, `seed-sample-data` Development guard).
- **Day 2:** Read `EmployeeImportExportService.cs` to trace template generation (`Lookups` sheet) + `dryRun` validation + transactional `CreateAsync` reuse.
- **Day 3:** Read `SampleDataSeeder.cs` to see deterministic seeding of 20 `DEMO-` employees using `AttendanceCalculator` and transactional rollback safety.
- **Day 4:** Read `DashboardPage.tsx` (Admin vs `MyDashboard`), `AuditLogsPage.tsx` (JSON field diff modal), `NotificationsPage.tsx`, `CommandPalette.tsx`, and lazy route setup in `App.tsx`.

**SQL Exercise:**
Write the single-roundtrip SQL query using scalar subqueries in a single `SELECT` that returns `ActiveEmployees`, `PresentToday`, `PendingLeaves`, and `LoansOutstanding` without joining all 4 tables into a Cartesian product.

**Pass/Fail Self-Check:**
Why does `ImportExcelAsync` call `IEmployeeService.CreateAsync` inside a database transaction rather than directly inserting `new Employee` into `DbContext`?

**Common Mistakes:**
- Allowing `seed-sample-data` in Staging/Production environments (always enforce `_env.IsDevelopment()` AND `[RequirePermission(Permissions.SettingsManage)]`).
- Letting bulk import partially insert 80 valid rows when row 81 fails validation (`dryRun` + transaction prevents orphan partial imports).

**Stretch Goal:**
Configure Vite `manualChunks` in `frontend/vite.config.ts` to split vendor libraries (`react`, `lucide-react`, `@tanstack/react-query`) so the main bundle stays well below 500 KB.

---

## What to Build Next (Practice Roadmap)

Once you have mastered Parts 1–20 in this repo, tackle these production-grade extensions:
1. **Integration Tests with Testcontainers:** Spin up real ephemeral SQL Server containers in xUnit (`Testcontainers.MsSql`) to test `PayrollRunService.FinalizeRunAsync`, `EmployeeImportExportService`, and `GROUPING SETS` reports end-to-end against real T-SQL.
2. **Refresh-Token Rotation & Revocation:** Add short-lived 15-minute access tokens + `HttpOnly` refresh cookies with family revocation on token reuse.
3. **Background Job Processing:** Add Hangfire or a `.NET Worker` (`BackgroundService`) for queued >10k row Excel/PDF report exports, daily document-expiry alerts, and scheduled year-end leave carry-forward.
4. **Azure Deployment & Key Vault:** Deploy the API to Azure App Service / Container Apps, the frontend to Azure Static Web Apps, switch `FileStorage:Provider` to `AzureBlob` (`AzureBlobStorageService.cs`), and move JWT secrets + SQL connection strings into Azure Key Vault.
5. **Progressive Tax Slabs (`WithholdingTaxHandler`):** Insert an income tax slab handler into `PayrollCalculator` backed by annual slab tables per `FiscalCalendarId`.
