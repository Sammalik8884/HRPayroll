# HR Payroll — Product Testing & LinkedIn Showcase Guide

Everything below uses your real running app: **Frontend** `http://localhost:5173` · **API / Swagger** `http://localhost:5276/swagger`.

---

## Part 1 — Quick Start & Demo Setup (10 min)

1. Make sure both servers are running (API `:5276`, Vite `:5173`).
2. Open `http://localhost:5173/login` and sign in with one of your Admin accounts.
   - **Forgot the password?** Click **Forgot password?** → enter your email → **Send reset link**. In development the page shows a **"Development / Demo Mode — Instant Reset"** panel; click **Reset Password Now** and set a new password (details in Module 1).
3. Load a realistic dataset in one click: **Settings → Developer Tools → Load Sample Data**. This creates departments, designations, 3 grades, ~20 employees, attendance, leaves, loans and advances.
   - It can only be run once (a second click returns "already seeded").
4. For recording: use a 1920×1080 browser window, hide bookmarks, zoom 100%, and keep Chrome DevTools closed until the mobile scene.

> [!NOTE]
> Sample data is added to your real `HRPayroll` database. If you want a clean recording database, point `ConnectionStrings:DefaultConnection` at a new database name, run `dotnet ef database update`, and register a fresh first user (the first user becomes Admin automatically).

---

## Part 2 — Module-by-Module Test Checklist

Tick each box. "Expected" is what must happen to pass.

### Module 1 — Authentication, Forgot & Reset Password
- [ ] **Register** at `/register` with a new email → Expected: success, redirected to login.
- [ ] **Login** with wrong password → Expected: clear error message, no crash.
- [ ] **Forgot password** (`/forgot-password`):
  - [ ] Invalid email format → inline validation error.
  - [ ] Unknown email → same generic success message (no account enumeration) and **no** instant-reset panel.
  - [ ] Your real email → success message **plus** the Dev/Demo panel with a token, 30‑min expiry and **Reset Password Now**.
- [ ] **Reset password** (`/reset-password`, prefilled from the link):
  - [ ] Mismatched confirm password → "Passwords do not match".
  - [ ] Wrong token → "Invalid or expired password reset token" with a link to request a new one.
  - [ ] Valid token + new password → redirected to `/login` with a green "Your password has been reset" banner.
  - [ ] Reuse the same token → rejected (**single use**).
  - [ ] Sign in with the old password → fails; with the new password → works.
- [ ] Rate limit: submitting forgot/reset more than 10 times per minute returns HTTP 429.

> [!IMPORTANT]
> The reset token is returned to the browser **only when the API runs in the Development environment**. In Production the API always returns the same generic message. Hook up an email provider (SMTP/SendGrid) before going live.

### Module 2 — Admin Dashboard (`/admin`) — company management
Open **Admin Dashboard** in the sidebar (or the button on `/dashboard`).
- [ ] KPI cards show Total / Active / Inactive companies, Departments, Active Employees, Platform Status. Clicking Active/Inactive filters the table.
- [ ] **Add Company** → fill name, email, phone, address → Expected: toast "Company created", appears in table with `0 depts · 0 employees`.
- [ ] Submit with an empty name → validation error.
- [ ] **Edit** the company, untick *active* → status badge turns Inactive; use the **power** icon to toggle it back.
- [ ] **View** → shows contact info, footprint cards and the departments that belong to it.
- [ ] Go to **Departments**, add a department under that company, return to `/admin` → count shows `1 depts`.
- [ ] **Delete** the company while it has a department → Expected: error toast (HTTP 409) explaining departments must be removed first.
- [ ] Delete the department, then delete the company → Expected: toast "Company deleted".
- [ ] Delete every company → table shows the empty state (no "failed to load" error).
- [ ] Mobile (360px): table becomes stacked cards with all actions reachable.
- [ ] `/dashboard` shows a **Companies Using Platform** card with **+ Add Company** (opens the modal automatically) and **Manage All Companies**.

### Module 3 — Users, Roles & Permissions
- [ ] **Users**: create a user, assign a role, suspend, activate, admin reset password.
- [ ] **Roles**: open *HR Manager*, toggle permissions, save; log in as that user and confirm menus appear/disappear.
- [ ] Log in as an *Employee* role user → sidebar limited to self-service pages; direct URL to `/admin` shows **Access Denied**.

### Module 4 — Organization & Master Data
- [ ] Companies, Departments, Designations, Grades, Sections, Shifts, Employee Status, Locations (geo tree) — create, edit, delete each.
- [ ] Settings → System defaults (EOBI/SESSI rates, weekend days) update and persist.
- [ ] Fiscal calendar: only one year can be "current".

### Module 5 — Employees
- [ ] Create an employee through all form sections; code is auto-generated.
- [ ] Duplicate CNIC → rejected.
- [ ] Upload a photo and a PDF document; download the document.
- [ ] Add a salary increment → history is append-only, current salary updates.
- [ ] **Org Chart** shows the hierarchy; assign a manager.
- [ ] Excel: export employees, download the import template, import a filled sheet (invalid rows reported).
- [ ] Search, filters and pagination work on the list.

### Module 6 — Attendance
- [ ] Mark single and bulk attendance; status (Present/Late/Half-day/Absent) follows the shift timings.
- [ ] Monthly calendar view for an employee.
- [ ] Upload a biometric CSV; duplicates are skipped and counted.
- [ ] Setup page: Ramzan shift override, rotating roster, holiday marking.

### Module 7 — Leave
- [ ] Apply for leave; days exclude weekends and public holidays.
- [ ] Insufficient balance → clear error.
- [ ] Manager approves / rejects; employee gets a bell notification.
- [ ] Year-end carry-forward and encashment.

### Module 8 — Loans & Advances
- [ ] Issue a loan (e.g. 100,000 over 3 months) → installments 33,333.33 / 33,333.33 / 33,333.34.
- [ ] Record a payment, early-close a loan.
- [ ] Advance above the grade limit → rejected; within limit → approve → recovered in payroll.

### Module 9 — Payroll Setup
- [ ] Define allowances, deductions, funds; assign per grade.
- [ ] Override one employee → **Customized** badge appears; remove override → reverts to grade value.
- [ ] Add a one-month addition → applies only to that month.
- [ ] What-If simulator: change basic salary → net pay preview without saving.

### Module 10 — Payroll Run, Payslips, Settlements
- [ ] Run a **provisional** payroll for the current month; review per-employee breakdown.
- [ ] Delete the provisional run and re-run (idempotent).
- [ ] Download one **PDF payslip** and the **bulk ZIP**.
- [ ] **Finalize** → loans/advances are recovered, run is locked, notifications sent.
- [ ] **Settlement**: full & final calculation (gratuity + leave encashment − loans) and PDF letter.
- [ ] Employee account → **My Payslips** only shows finalized payslips.

### Module 11 — Reports
- [ ] Open each report (attendance, payroll summary, bank transfer, EOBI, SESSI, fund, loans, advances, leave balance).
- [ ] Export each as CSV, Excel and PDF; Excel has frozen header and totals.

### Module 12 — Audit, Search, Responsiveness
- [ ] **Audit Log**: edit a record, open the log entry → old/new values diff; passwords/tokens show as `***`.
- [ ] `Ctrl+K` command palette finds pages (including *Admin Dashboard*) and employees.
- [ ] DevTools device toolbar: 360px (phone), 768px (tablet), 1366px (Chromebook), 1920px (desktop) — no horizontal scrolling, forms centered, tables become cards on phones.

---

## Part 3 — Showcase Playbook (LinkedIn, GitHub, Portfolio)

### 2.5-minute demo video script
| Time | Scene | What to show |
|---|---|---|
| 0:00–0:10 | Hook | Title card: "Built a full HR & Payroll platform — .NET 10 + React". Cut to the dashboard. |
| 0:10–0:35 | Auth & security | Login, **Forgot password → instant reset**, role-based menus. |
| 0:35–1:00 | Admin Dashboard | Add a company, toggle status, show department/employee counts, show delete protection. |
| 1:00–1:30 | Employees | Create employee, photo upload, org chart, Excel import. |
| 1:30–2:00 | Payroll engine | Run provisional payroll → open breakdown → PDF payslip → finalize. |
| 2:00–2:20 | Reports & audit | Export Excel report, open audit diff. |
| 2:20–2:30 | Responsive | Split-screen desktop vs 360px phone, then call to action + GitHub link. |

Tips: record with OBS or Loom at 1080p, add captions (most LinkedIn viewers watch muted), keep it under 3 minutes.

### Screenshot carousel (8 slides)
1. Admin Dashboard (KPI cards + company table)
2. Dashboard with charts
3. Employee profile
4. Payroll run breakdown
5. PDF payslip
6. Reports export (Excel open)
7. Audit log diff
8. Phone (360px) next to desktop view

### LinkedIn post — engineering version
> I just finished building an enterprise **HR & Payroll platform** from scratch.
>
> **Backend:** .NET 10, Clean Architecture (Domain / Application / Infrastructure / API), EF Core + SQL Server, JWT with refresh-token rotation, RBAC with granular permissions, FluentValidation, Serilog, rate limiting.
> **Payroll:** a 13-step Chain-of-Responsibility engine (attendance, overtime, 3-level allowance priority, EOBI/SESSI, loans, advances) running in parallel, atomic runs, QuestPDF payslips and ZIP export.
> **Frontend:** React + TypeScript + React Query, fully responsive from 360px phones to desktop.
> **Quality:** 59 unit tests and a 260-operation live API test sweep.
> **Extras:** multi-company admin console, secure single-use password reset, field-level audit trail, Excel import/export.
>
> Demo below 👇 — feedback welcome!
>
> #dotnet #csharp #react #typescript #cleanarchitecture #sqlserver #fullstack #softwareengineering #payroll

### LinkedIn post — product version
> Payroll is where small mistakes get expensive. So I built an HR & Payroll system that handles the whole cycle: employees → attendance → leave → loans → payroll → payslips → reports, with a full audit trail and role-based access.
>
> One login, many companies, works on phone and desktop. Short demo ⬇️
>
> #HR #Payroll #SaaS #dotnet #react #buildinpublic

### Resume / portfolio bullets
- Designed and built a multi-company HR & Payroll platform (.NET 10, EF Core, React/TypeScript) with RBAC, audit logging and responsive UI.
- Implemented a 13-step parallel payroll engine with atomic runs, PDF/ZIP payslips and Excel/CSV/PDF reporting.
- Delivered 59 unit tests and a 260-operation automated API verification suite; added OWASP-aligned password reset (hashed, single-use, expiring tokens, rate-limited).

### GitHub readiness checklist
- [ ] `README.md` with screenshots and setup steps.
- [ ] Never commit real connection strings or the JWT secret (`appsettings.json` → user-secrets/env vars).
- [ ] Add the demo GIF/video link at the top of the README.
- [ ] Pin the repository on your profile and add topics: `dotnet`, `react`, `payroll`, `clean-architecture`.

---

## 6. Multi-Role Workflow & Employee Self-Service Walkthrough

The login screen (`/login`) includes a **1-Click Role Workflow Switcher** pre-seeded with realistic accounts across all five organizational tiers (shared demo password: `Demo@1234`):

| Role | Demo Account | Primary Workspace & Permissions |
|---|---|---|
| **Employee** | `fatima.employee@fieldzenpro.com` | **My Workspace (Self-Service Portal):** 1-click daily Check-In / Check-Out, personal profile & shift summary, monthly attendance calendar, leave entitlements & leave application, salary advance requests, active loan balances, and PDF payslip downloads. Clean 4-item sidebar with zero admin clutter. |
| **Dept Manager** | `danish.manager@fieldzenpro.com` | **Team Approvals Queue + My Self-Service:** Reviews pending leave and advance requests strictly for direct/indirect reports via org-hierarchy traversal, views team attendance & reports, and toggles to **My Self-Service** for personal attendance/payslips. |
| **HR Manager** | `zainab.hr@fieldzenpro.com` | **People, Master Data & Attendance:** Full onboarding, org chart & hierarchy privileges, biometric upload, rosters, leave quotas/carry-forward, and company master data. |
| **Payroll Officer** | `usman.payroll@fieldzenpro.com` | **Payroll Engine, Loans & Finance Sync:** Allowances/deductions/funds setup, loans & installment schedules, 13-step provisional/final payroll runs, QuestPDF payslips, full-and-final settlements, and ERP finance sync. |
| **Platform Admin** | Your admin login | **Full Platform Control (`*`):** Multi-company `/admin` console, user-to-employee account linking (`/users`), custom RBAC role matrices (`/roles`), system defaults, and immutable audit logs (`/audit-logs`). |

### End-to-End 60-Second Multi-Role Demo Flow
1. **Employee (`fatima.employee@fieldzenpro.com`):** Sign in via 1-click fill → click **Check In Now** on *My Workspace* → open **Leaves** and submit a 2-day Casual Leave request.
2. **Dept Manager (`danish.manager@fieldzenpro.com`):** Sign in → see Fatima's request highlighted in the **Team Approvals Queue** on `/dashboard` → click **Review Leaves** and approve it (triggers notification + updates balance).
3. **Payroll Officer (`usman.payroll@fieldzenpro.com`):** Sign in → run or finalize monthly payroll under **Payroll** (automatically resolving attendance, approved leaves, loan installments, advances, EOBI/SESSI).
4. **Employee (`fatima.employee@fieldzenpro.com`):** Sign back in → view updated leave balance, check out for the day, and download the finalized QuestPDF payslip from **My Payslips**.
