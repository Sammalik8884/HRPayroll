# Enterprise HRM & Payroll

Full-stack Human Resource Management and Payroll system built on Clean Architecture with ASP.NET Core 10 Web API, Entity Framework Core (SQL Server), and React + TypeScript + Vite (responsive across mobile, tablet, Chromebook, laptop, and desktop viewports).

## Architecture Overview

The solution (`HRPayroll.sln`) follows a strict 4-layer Clean Architecture dependency graph (`EnterpriseHRM` → `Infrastructure` → `Application` → `Domain`), accompanied by `Tests/HRPayroll.Tests`:

- **`Domain`** — Core entities (`BaseEntity`, `AuditableEntity`), enums, domain logic, and repository/Unit-of-Work contracts (`IRepository<T>`, `IUnitOfWork`) with zero external persistence or HTTP dependencies.
- **`Application`** — DTOs, AutoMapper profiles, FluentValidation validators, pure domain/calculation helpers (attendance calculation, 13-step payroll engine, CSV/attendance-register builders), permission definitions (`Permissions`), and service interfaces.
- **`Infrastructure`** — EF Core `HRPayrollDbContext`, migrations, query filters & audit-log interceptor, service implementations, EPPlus Excel import/export & reporting, QuestPDF slip & report generators, biometric CSV/Excel parsers, local/Azure file storage, and startup/sample seeders (`DbSeeder`, `SampleDataSeeder`).
- **`EnterpriseHRM` (`HRPayroll.API`)** — ASP.NET Core Web API controllers, JWT Bearer authentication, permission policies, Serilog logging, rate limiting (login policy), correlation-ID and exception middleware, and Swagger UI.
- **`Tests/HRPayroll.Tests`** — Unit tests covering attendance computation, payroll calculation engine, leave/settlement helpers, CSV reporting, and attendance-register formatting.
- **`frontend`** — React 18, TypeScript (`strict`), React Router v6, TanStack Query, Zustand auth/toast stores, Lucide icons, responsive UI kit (`DataTable` with desktop table + mobile cards, `Pagination`, `Modal`, CSS charts, `NotificationBell`, and `Ctrl/Cmd+K` `CommandPalette`).

### Core Patterns
- **Repository & Unit of Work** over EF Core `DbContext` with transaction support.
- **Permission-Based RBAC** (`RequirePermission` attribute / `IPermissionService`) backed by role-permission claims and frontend `usePermission` guards.
- **Auditing & Soft Deletes** with global `IsDeleted` query filters (where applicable) and an `AuditLog` trail.
- **Server-Side Pagination** across list and report endpoints (`PagedResult<T>`).

---

## Prerequisites

- **.NET 10 SDK** (`net10.0` target framework across projects)
- **SQL Server LocalDB** (`(localdb)\mssqllocaldb`) or SQL Server instance configured under `ConnectionStrings:DefaultConnection` in `EnterpriseHRM/appsettings.json` / `appsettings.Development.json`
- **Node.js 18+** and `npm`

---

## Local Setup & Running

### 1. Apply Database Migrations
Ensure SQL Server LocalDB is running, then apply EF Core migrations:

```powershell
dotnet ef database update --project Infrastructure --startup-project EnterpriseHRM
```

> **Note:** On API startup (`Program.cs`), `DbSeeder.SeedAsync` automatically seeds default roles, role permissions, and system configuration keys (`EOBI.*`, `SESSI.*`, `Payroll.*`, `Attendance.*`, `Gratuity.*`, `Employee.*`). Migrations are applied with `dotnet ef database update` above.

### 2. Run the Backend API (`:5276`)

```powershell
dotnet run --project EnterpriseHRM
```

- API base URL: `http://localhost:5276`
- Swagger UI (Development): `http://localhost:5276/swagger`
- Health check: `GET http://localhost:5276/api/system/health`

### 3. Run the Frontend (`:5173`)

```powershell
cd frontend
npm install
npm run dev
```

- Frontend dev server: `http://localhost:5173` (configured to call `http://localhost:5276/api`).

---

## First-User Admin Bootstrap

`AuthService.RegisterAsync` checks whether any user is currently assigned the `Admin` role:
- The **first registered user** is automatically assigned **both `Admin` and `Employee`** roles so initial setup can manage users, roles, master data, payroll, and settings immediately.
- Subsequent self-registered users receive only the `Employee` role unless an administrator assigns additional roles via **Users**.

---

## Roles & Permissions Summary

`DbSeeder` seeds five default roles:

| Role | Scope |
| --- | --- |
| **Admin** | Wildcard (`*`) — full access across every module, user/role administration, audit logs, and system settings. |
| **HR Manager** | Employee lifecycle, documents, salary increments, org hierarchy, attendance, leave management/approvals, loans, advances, final settlements, master data, reports, and read-only payroll/payslip views. |
| **Payroll Officer** | Payroll setup (allowances, deductions, funds, OT rules, grade mappings), payroll runs, finalization, payslips, settlements, loans, advances, and payroll/statutory reports. |
| **Manager** | Team visibility (`Employees.View`, `Attendance.View`, `Leave.View`), leave & advance approvals, and reports. |
| **Employee** | Self-service leave applications, salary advance requests, and personal payslips (`Leave.Apply`, `Advances.Request`, `Payslips.View`). |

Permission codes follow `<Module>.<Action>` (including `Employees.*`, `Documents.Manage`, `Salary.Manage`, `Hierarchy.Manage`, `Attendance.*`, `Leave.*`, `Loans.*`, `Advances.*`, `PayrollSetup.Manage`, `Payroll.*`, `Payslips.View`, `Settlement.Manage`, `Reports.View`, `Audit.View`, `Users.Manage`, `Roles.Manage`, `Settings.Manage`, and `MasterData.Manage`).

---

## Loading Sample Data (Development Only)

No demo employees are seeded automatically at startup. To populate sample data in **Development**:

1. Sign in as a user with `Settings.Manage` (e.g., the first registered Admin).
2. Open **Settings** → **Developer Tools** → click **Load Sample Data**.
3. This calls `POST /api/system/seed-sample-data` inside a transaction and creates a demo company, 5 departments, 10 designations, grades `G1`–`G3`, shifts, statuses, leave quotas, payroll rules, recurring holidays, 20 `DEMO-001`..`DEMO-020` employees, recent attendance logs, a loan, an advance, and sample leaves.

The endpoint is guarded by `IHostEnvironment.IsDevelopment()` and `Settings.Manage`, and rejects repeat runs with `409 Conflict`.

---

## Running Tests

```powershell
dotnet test HRPayroll.sln
```

Build and type-check the frontend:

```powershell
cd frontend
npx tsc -b
npm run build
```

---

## Learning Guide

A full 20-part day-by-day architectural walkthrough mapped directly to files, patterns, SQL exercises, and self-checks in this codebase is available at [`docs/learning_guide.md`](docs/learning_guide.md).

---

## API Endpoint Groups

All routes below match the live Swagger definition (`171` endpoints under `/swagger/v1/swagger.json`):

- **Auth & Identity** (`/api/auth`, `/api/users`, `/api/roles`) — registration, JWT login/refresh/logout, `/api/auth/me`, permission catalog, user-role assignment.
- **System & Settings** (`/api/system/health`, `/api/system/seed-sample-data`, `/api/system-defaults`, `/api/fiscal-calendars`, `/api/public-holidays`, `/api/leave-types`) — health check, sample seeder, parameters, calendars.
- **Organization & Locations** (`/api/companies`, `/api/departments`, `/api/departments/{departmentId}/locations`, `/api/designation`, `/api/grade`, `/api/sections`, `/api/shifts`, `/api/employeestatus`, `/api/locations`, `/api/geo-locations`).
- **Employees & Hierarchy** (`/api/employees`, `/api/employees/lookup`, `/api/employees/{id}/photo`, `/api/employees/{id}/create-login`, `/api/employees/{employeeId}/documents`, `/api/employees/{employeeId}/salary/current`, `/api/employees/{employeeId}/salary/history`, `/api/employees/{employeeId}/salary/increment`, `/api/employees/{employeeId}/references`, `/api/employees/export`, `/api/employees/import`, `/api/employees/import/template`, `/api/hierarchy`).
- **Attendance, Ramzan & Rosters** (`/api/attendance`, `/api/ramzan-settings`, `/api/rosters`) — single/bulk marking, calendar/summaries, biometric upload, holiday marking, Ramzan shift maps, shift rosters & rotation generator.
- **Leave, Loans & Advances** (`/api/leaves`, `/api/grade-leaves`, `/api/leave-forwards`, `/api/leave-encashments`, `/api/loans`, `/api/employees/{employeeId}/loans`, `/api/advances`, `/api/employees/{employeeId}/advances`, `/api/advance-rules`, `/api/grade-advances`).
- **Payroll & Settlements** (`/api/allowances`, `/api/deductions`, `/api/funds`, `/api/overtime-rules`, `/api/grade-allowances`, `/api/grade-deductions`, `/api/grade-funds`, `/api/employees/{employeeId}/allowance-overrides`, `/api/employees/{employeeId}/deduction-overrides`, `/api/employees/{employeeId}/fund-overrides`, `/api/employees/{employeeId}/salary-structure`, `/api/month-allowances`, `/api/month-deductions`, `/api/month-funds`, `/api/payroll-runs`, `/api/payroll/simulate`, `/api/payslips`, `/api/settlements`).
- **Reports, Audit, Notifications, Dashboard & Search** (`/api/reports/catalog`, `/api/reports/{key}`, `/api/reports/{key}/csv`, `/api/reports/{key}/xlsx`, `/api/reports/{key}/pdf`, `/api/audit-logs`, `/api/notifications`, `/api/dashboard`, `/api/search`).

---

## Known Limitations

- **Offline NuGet Cache:** Package restore in offline environments relies on packages cached under `%USERPROFILE%\.nuget\packages` (`--no-restore` / `--source`).
- **EPPlus License:** Configured for non-commercial personal use via `ExcelPackage.License.SetNonCommercialPersonal("Enterprise HRM")`; commercial deployments require an EPPlus commercial license.
- **QuestPDF License:** Configured with `QuestPDF.Settings.License = LicenseType.Community`; organizations above QuestPDF's Community revenue threshold require a commercial license.
- **Report Row Cap:** Interactive report previews and synchronous exports (`CSV`, `Excel`, `PDF`) are capped at **10,000 rows** (`MaxReportRows = 10_000`) to protect request memory and response times.
