# Enterprise HRM Mobile Application (Google Play Store & iOS — Expo React Native)

Built with the exact FieldZenPro & FzpERP High-Contrast Light Theme (`#FFFFFF` / `#F8FAFC` / `#1E3A8A` / `#15803D` / `#F97316`) and detached floating rounded pill navigation header, connected to `https://enterprise-hrm-60450.azurewebsites.net/api` and `https://hrm.fieldzenpro.com`.

## Key Modules (100% Synced with Enterprise HRM Web)
1. Zero-Friction Instant Sandbox + 1-Tap Role Switcher (`HR Manager`, `Payroll Officer`, `Dept Manager`, `Employee`) + Cloud Sign-In & Account Creation.
2. 1-Screen Executive & People Hub: 1-Tap Mobile Shift Punch, active headcount, daily attendance coverage, Employee 360° Directory, paginated User Activity Audit Trail, and flat international pricing (`$149 / $349 / $699/mo` monthly; `$119 / $279 / $559/mo` annual + `$799/mo` FzpERP + HRM Connected Suite).
3. Shifts, Field Attendance & Holiday-Aware Leaves: Punch in/out, mark crew shift attendance & overtime hours, apply for full/half-day paid leaves, and approve pending leave requests in one tap.
4. 13-Step Statutory Payroll Engine & What-If Simulator: Run monthly payroll cycles, finalize runs, share bank IBAN disbursement summaries, and inspect itemized 13-step payslips with real-time basic salary what-if overrides.
5. Loans, Salary Advances & End-of-Service (EOS) Settlements: Request/approve salary advances with automatic payroll recovery, issue multi-installment employee loans, and finalize gratuity + leave encashment settlements.
6. Standalone or 1-Click Connected FzpERP Finance Bridge: Toggle between Standalone HRM Mode and Connected FzpERP Double-Entry Mode (`Dr = Cr` balanced journal vouchers).
7. Offline Working Mode: Full on-device workspace caching and offline outbox queue that syncs automatically when mobile signal returns.
8. Google Play Store Ready: `com.fieldzenpro.hrm`, 1024x1024 icons, adaptive icon, splash screen, Android App Bundle (`app-bundle` `.aab`), zero unnecessary Android permissions, and zero user-facing technical jargon or asterisks.

## Build & Verify
```bash
cd mobile
npm install
npm run typecheck
npx expo export --platform android
```

## Google Play Store Build (.AAB)
```bash
eas build --platform android --profile production
```
