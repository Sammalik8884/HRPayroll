import AsyncStorage from "@react-native-async-storage/async-storage";

export const HRM_API_BASE_URL = "https://enterprise-hrm-60450.azurewebsites.net/api";
export const HRM_WEB_PORTAL_URL = "https://hrm.fieldzenpro.com";
export const ERP_PORTAL_URL = "https://erp.fieldzenpro.com";

export type HrmRoleKey = "HR Manager" | "Payroll Officer" | "Dept Manager" | "Employee";

export interface HrmDemoRolePreset {
  role: HrmRoleKey;
  desc: string;
  email: string;
}

export const HRM_DEMO_ROLES: HrmDemoRolePreset[] = [
  { role: "HR Manager", desc: "People & Attendance", email: "zainab.hr@fieldzenpro.com" },
  { role: "Payroll Officer", desc: "Payroll & Finance", email: "usman.payroll@fieldzenpro.com" },
  { role: "Dept Manager", desc: "Team Approvals", email: "danish.manager@fieldzenpro.com" },
  { role: "Employee", desc: "Self-Service Portal", email: "fatima.employee@fieldzenpro.com" },
];

export interface HrmEmployee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentName: string;
  designationName: string;
  gradeName: string;
  basicSalary: number;
  joiningDate: string;
  isActive: boolean;
}

export interface HrmAttendanceRow {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  attendanceDate: string;
  timeIn: string | null;
  timeOut: string | null;
  status: "Present" | "Late" | "Leave" | "Absent" | "HalfDay";
  workHours: number;
  otHours: number;
  lateMinutes: number;
  shiftName: string;
}

export interface HrmLeaveItem {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  isHalfDay: boolean;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface HrmPayrollRun {
  id: number;
  year: number;
  month: number;
  status: "Provisional" | "Final";
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  statutoryTotal: number;
  recoveriesTotal: number;
  erpSyncStatus: "StandaloneRecorded" | "Pending" | "Synced";
  erpVoucherNumber: string | null;
  runDate: string;
}

export interface HrmPayslipPreview {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  designationName: string;
  gradeName: string;
  year: number;
  month: number;
  presentDays: number;
  lateDays: number;
  overtimeHours: number;
  basicSalary: number;
  housingAllowance: number;
  fieldAllowance: number;
  overtimePay: number;
  grossSalary: number;
  lateProrationDeduction: number;
  advanceRecovery: number;
  loanInstallment: number;
  statutoryTaxAndFund: number;
  employerContribution: number;
  netSalary: number;
}

export interface HrmAdvanceItem {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  amount: number;
  recoveryMonth: string;
  reason: string;
  status: "Pending" | "Approved" | "Recovered";
  erpSyncStatus: string;
  erpVoucherNumber?: string | null;
}

export interface HrmLoanItem {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  loanAmount: number;
  remainingBalance: number;
  totalInstallments: number;
  remainingInstallments: number;
  installmentAmount: number;
  status: "Active" | "Closed";
  erpVoucherNumber?: string | null;
}

export interface HrmSettlementItem {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  separationType: "Resignation" | "Retirement" | "ContractEnd";
  yearsOfService: number;
  gratuityAmount: number;
  leaveEncashmentAmount: number;
  pendingSalary: number;
  recoveriesDeduction: number;
  netSettlement: number;
  isFinal: boolean;
  erpVoucherNumber?: string | null;
}

export interface HrmFinanceSyncEvent {
  id: number;
  eventType: "PAYROLL_RUN_FINALIZED" | "ADVANCE_APPROVED" | "LOAN_ISSUED" | "SETTLEMENT_FINALIZED" | string;
  referenceCode: string;
  grossAmount: number;
  netDisbursementAmount: number;
  statutoryLiabilitiesAmount: number;
  recoveriesAmount: number;
  syncStatus: "StandaloneRecorded" | "Pending" | "Synced";
  externalVoucherNumber: string | null;
  createdAt: string;
}

export interface HrmAuditItem {
  id: number;
  entityName: string;
  action: "Created" | "Approved" | "Finalized" | "Synced" | string;
  changedBy: string;
  summary: string;
  changedAt: string;
}

export interface HrmPlanTier {
  name: string;
  blurb: string;
  monthlyUsd: number;
  annualMonthlyUsd: number;
  cap: string;
  featured?: boolean;
  features: string[];
}

export const HRM_INTERNATIONAL_PLANS: HrmPlanTier[] = [
  {
    name: "Growth HR & Payroll",
    blurb: "Complete HR & 13-step payroll for single-entity teams leaving spreadsheets",
    monthlyUsd: 149,
    annualMonthlyUsd: 119,
    cap: "Up to 30 employees · 1 company",
    features: [
      "Employee 360° profiles, org chart & documents",
      "Attendance, shifts & holiday-aware business-day leaves",
      "13-step statutory payroll engine & PDF payslips",
      "Mobile employee self-service portal & role switcher",
    ],
  },
  {
    name: "Multi-Entity Business",
    blurb: "For growing multi-company groups needing biometric sync, loans & reports",
    monthlyUsd: 349,
    annualMonthlyUsd: 279,
    cap: "Up to 120 employees · Up to 5 companies",
    featured: true,
    features: [
      "Everything in Growth HR & Payroll",
      "Multi-company admin console under one login",
      "Biometric CSV, seasonal shifts & mobile field punch",
      "3-layer custom pay overrides & what-if salary simulator",
      "Loans, salary advances & automatic payroll recovery",
    ],
  },
  {
    name: "Enterprise Group",
    blurb: "For large corporate & contracting groups needing ERP ledger sync & audit control",
    monthlyUsd: 699,
    annualMonthlyUsd: 559,
    cap: "Up to 400 employees · Unlimited companies",
    features: [
      "Everything in Multi-Entity Business",
      "Full & final gratuity settlements with PDF letters",
      "1-click FzpERP & FieldZenPro double-entry ledger sync",
      "Paginated user audit trail & white-glove data migration",
    ],
  },
];

export const fmtHrmMoney = (amount: number, currency = "USD"): string => {
  const n = Number(amount) || 0;
  if (currency === "PKR") {
    return "PKR " + Math.round(n).toLocaleString("en-US");
  }
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function decodeBase64Utf8(input: string): string {
  let b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let str = "";
  for (let bc = 0, bs = 0, buffer: any, i = 0; (buffer = b64.charAt(i++)); ) {
    buffer = chars.indexOf(buffer);
    if (~buffer) {
      bs = bc % 4 ? bs * 64 + buffer : buffer;
      if (bc++ % 4) str += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)));
    }
  }
  return decodeURIComponent(
    str
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
}

export function isHrmJwtExpired(token?: string | null, savedAtRaw?: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return false;
    const payload = JSON.parse(decodeBase64Utf8(parts[1]));
    if (!payload || typeof payload.exp !== "number") return false;
    const refSec = typeof payload.iat === "number" ? payload.iat : typeof payload.nbf === "number" ? payload.nbf : null;
    const lifetimeMs = refSec !== null && payload.exp > refSec ? (payload.exp - refSec) * 1000 : 8 * 60 * 60 * 1000;
    const savedAtMs = savedAtRaw ? Number(savedAtRaw) : NaN;
    if (Number.isFinite(savedAtMs) && savedAtMs > 0) {
      const elapsedMs = Date.now() - savedAtMs;
      if (elapsedMs < 0) return false;
      return elapsedMs >= lifetimeMs - 5000;
    }
    return false;
  } catch {
    return false;
  }
}

export function compute13StepPayslip(emp: HrmEmployee, basicOverride?: number): HrmPayslipPreview {
  const basic = basicOverride && basicOverride > 0 ? basicOverride : emp.basicSalary;
  const housingAllowance = Math.round(basic * 0.2);
  const fieldAllowance = Math.round(basic * 0.1);
  const overtimeHours = 8;
  const overtimePay = Math.round((basic / 176) * 1.5 * overtimeHours);
  const grossSalary = basic + housingAllowance + fieldAllowance + overtimePay;
  const lateProrationDeduction = 0;
  const advanceRecovery = emp.id === 101 ? 350 : 0;
  const loanInstallment = emp.id === 103 ? 250 : 0;
  const statutoryTaxAndFund = Math.round(grossSalary * 0.11);
  const employerContribution = Math.round(basic * 0.085);
  const netSalary = Math.max(0, grossSalary - lateProrationDeduction - advanceRecovery - loanInstallment - statutoryTaxAndFund);
  const now = new Date();
  return {
    employeeId: emp.id,
    employeeCode: emp.employeeCode,
    employeeName: emp.fullName,
    departmentName: emp.departmentName,
    designationName: emp.designationName,
    gradeName: emp.gradeName,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    presentDays: 22,
    lateDays: 0,
    overtimeHours,
    basicSalary: basic,
    housingAllowance,
    fieldAllowance,
    overtimePay,
    grossSalary,
    lateProrationDeduction,
    advanceRecovery,
    loanInstallment,
    statutoryTaxAndFund,
    employerContribution,
    netSalary,
  };
}

export function buildSeedHrmWorkspace() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const minsAgo = (m: number) => new Date(now.getTime() - m * 60000).toISOString();

  const employees: HrmEmployee[] = [
    { id: 101, employeeCode: "EMP-0101", fullName: "Salman Khan", departmentName: "Field Engineering", designationName: "Lead MEP Engineer", gradeName: "Grade G4", basicSalary: 4800, joiningDate: "2022-03-15", isActive: true },
    { id: 102, employeeCode: "EMP-0102", fullName: "Zainab Malik", departmentName: "Human Resources", designationName: "HR & Compliance Lead", gradeName: "Grade G4", basicSalary: 4400, joiningDate: "2021-08-01", isActive: true },
    { id: 103, employeeCode: "EMP-0103", fullName: "Danish Tariq", departmentName: "Project Operations", designationName: "Operations Manager", gradeName: "Grade G5", basicSalary: 5600, joiningDate: "2020-05-10", isActive: true },
    { id: 104, employeeCode: "EMP-0104", fullName: "Usman Raza", departmentName: "Finance & Payroll", designationName: "Payroll Controller", gradeName: "Grade G4", basicSalary: 4600, joiningDate: "2022-11-20", isActive: true },
    { id: 105, employeeCode: "EMP-0105", fullName: "Fatima Noor", departmentName: "Commercial Estimation", designationName: "BOQ & Cost Analyst", gradeName: "Grade G3", basicSalary: 3600, joiningDate: "2023-04-03", isActive: true },
    { id: 106, employeeCode: "EMP-0106", fullName: "Mike Reynolds", departmentName: "Field Engineering", designationName: "Senior Commissioning Tech", gradeName: "Grade G3", basicSalary: 3900, joiningDate: "2023-01-12", isActive: true },
  ];

  const attendance: HrmAttendanceRow[] = [
    { id: 1, employeeId: 101, employeeCode: "EMP-0101", employeeName: "Salman Khan", departmentName: "Field Engineering", attendanceDate: today, timeIn: "08:02", timeOut: "17:35", status: "Present", workHours: 9.5, otHours: 1.5, lateMinutes: 0, shiftName: "Morning Field Shift (08:00-17:00)" },
    { id: 2, employeeId: 102, employeeCode: "EMP-0102", employeeName: "Zainab Malik", departmentName: "Human Resources", attendanceDate: today, timeIn: "08:55", timeOut: "17:30", status: "Present", workHours: 8.5, otHours: 0.5, lateMinutes: 0, shiftName: "HQ Standard (09:00-17:30)" },
    { id: 3, employeeId: 103, employeeCode: "EMP-0103", employeeName: "Danish Tariq", departmentName: "Project Operations", attendanceDate: today, timeIn: "09:18", timeOut: null, status: "Late", workHours: 6.5, otHours: 0, lateMinutes: 18, shiftName: "HQ Standard (09:00-17:30)" },
    { id: 4, employeeId: 104, employeeCode: "EMP-0104", employeeName: "Usman Raza", departmentName: "Finance & Payroll", attendanceDate: today, timeIn: "08:50", timeOut: "17:40", status: "Present", workHours: 8.8, otHours: 0.8, lateMinutes: 0, shiftName: "HQ Standard (09:00-17:30)" },
    { id: 5, employeeId: 105, employeeCode: "EMP-0105", employeeName: "Fatima Noor", departmentName: "Commercial Estimation", attendanceDate: today, timeIn: null, timeOut: null, status: "Leave", workHours: 0, otHours: 0, lateMinutes: 0, shiftName: "HQ Standard (09:00-17:30)" },
    { id: 6, employeeId: 106, employeeCode: "EMP-0106", employeeName: "Mike Reynolds", departmentName: "Field Engineering", attendanceDate: today, timeIn: "07:56", timeOut: "17:15", status: "Present", workHours: 9.3, otHours: 1.3, lateMinutes: 0, shiftName: "Morning Field Shift (08:00-17:00)" },
  ];

  const leaves: HrmLeaveItem[] = [
    { id: 201, employeeId: 106, employeeCode: "EMP-0106", employeeName: "Mike Reynolds", departmentName: "Field Engineering", leaveTypeName: "Annual Paid Leave", startDate: today, endDate: today, totalDays: 2, isHalfDay: false, reason: "Family travel & scheduled rest", status: "Pending" },
    { id: 202, employeeId: 101, employeeCode: "EMP-0101", employeeName: "Salman Khan", departmentName: "Field Engineering", leaveTypeName: "Casual Leave", startDate: today, endDate: today, totalDays: 0.5, isHalfDay: true, reason: "Afternoon medical appointment", status: "Pending" },
    { id: 203, employeeId: 105, employeeCode: "EMP-0105", employeeName: "Fatima Noor", departmentName: "Commercial Estimation", leaveTypeName: "Paid Sick Leave", startDate: today, endDate: today, totalDays: 1, isHalfDay: false, reason: "Flu recovery", status: "Approved" },
  ];

  const payrollRuns: HrmPayrollRun[] = [
    {
      id: 52,
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      status: "Provisional",
      employeeCount: 6,
      totalGross: 35640,
      totalNet: 30980,
      statutoryTotal: 3860,
      recoveriesTotal: 800,
      erpSyncStatus: "Pending",
      erpVoucherNumber: null,
      runDate: today,
    },
    {
      id: 51,
      year: now.getFullYear(),
      month: Math.max(1, now.getMonth()),
      status: "Final",
      employeeCount: 6,
      totalGross: 34920,
      totalNet: 30340,
      statutoryTotal: 3780,
      recoveriesTotal: 800,
      erpSyncStatus: "Synced",
      erpVoucherNumber: "JV-FZP-202611-051",
      runDate: "2026-11-30",
    },
  ];

  const advances: HrmAdvanceItem[] = [
    { id: 301, employeeId: 101, employeeCode: "EMP-0101", employeeName: "Salman Khan", departmentName: "Field Engineering", amount: 550, recoveryMonth: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`, reason: "Site mobilization & travel expenses", status: "Pending", erpSyncStatus: "Pending" },
    { id: 302, employeeId: 106, employeeCode: "EMP-0106", employeeName: "Mike Reynolds", departmentName: "Field Engineering", amount: 400, recoveryMonth: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`, reason: "Emergency home utility advance", status: "Approved", erpSyncStatus: "Synced", erpVoucherNumber: "JV-ADV-0302" },
  ];

  const loans: HrmLoanItem[] = [
    { id: 401, employeeId: 103, employeeCode: "EMP-0103", employeeName: "Danish Tariq", departmentName: "Project Operations", loanAmount: 3000, remainingBalance: 1750, totalInstallments: 12, remainingInstallments: 7, installmentAmount: 250, status: "Active", erpVoucherNumber: "JV-LOAN-0401" },
    { id: 402, employeeId: 105, employeeCode: "EMP-0105", employeeName: "Fatima Noor", departmentName: "Commercial Estimation", loanAmount: 1800, remainingBalance: 900, totalInstallments: 9, remainingInstallments: 4, installmentAmount: 200, status: "Active", erpVoucherNumber: "JV-LOAN-0402" },
  ];

  const settlements: HrmSettlementItem[] = [
    { id: 501, employeeId: 103, employeeCode: "EMP-0098", employeeName: "Kamran Siddiqui", departmentName: "Project Operations", separationType: "Resignation", yearsOfService: 4.5, gratuityAmount: 4200, leaveEncashmentAmount: 1150, pendingSalary: 1850, recoveriesDeduction: 400, netSettlement: 6800, isFinal: false },
    { id: 502, employeeId: 104, employeeCode: "EMP-0084", employeeName: "haris Mehmood".replace(/^h/, "H"), departmentName: "Field Engineering", separationType: "ContractEnd", yearsOfService: 3.0, gratuityAmount: 2700, leaveEncashmentAmount: 640, pendingSalary: 1420, recoveriesDeduction: 0, netSettlement: 4760, isFinal: true, erpVoucherNumber: "JV-EOS-0502" },
  ];

  const syncEvents: HrmFinanceSyncEvent[] = [
    { id: 801, eventType: "PAYROLL_RUN_FINALIZED", referenceCode: `PR-${now.getFullYear()}-${String(Math.max(1, now.getMonth())).padStart(2, "0")}`, grossAmount: 34920, netDisbursementAmount: 30340, statutoryLiabilitiesAmount: 3780, recoveriesAmount: 800, syncStatus: "Synced", externalVoucherNumber: "JV-FZP-202611-051", createdAt: minsAgo(420) },
    { id: 802, eventType: "ADVANCE_APPROVED", referenceCode: "ADV-0302", grossAmount: 400, netDisbursementAmount: 400, statutoryLiabilitiesAmount: 0, recoveriesAmount: 0, syncStatus: "Synced", externalVoucherNumber: "JV-ADV-0302", createdAt: minsAgo(240) },
    { id: 803, eventType: "SETTLEMENT_FINALIZED", referenceCode: "EOS-0502", grossAmount: 4760, netDisbursementAmount: 4760, statutoryLiabilitiesAmount: 0, recoveriesAmount: 0, syncStatus: "Synced", externalVoucherNumber: "JV-EOS-0502", createdAt: minsAgo(150) },
  ];

  const auditLogs: HrmAuditItem[] = [
    { id: 901, entityName: "PayrollRun", action: "Created", changedBy: "Usman Raza (Payroll Officer)", summary: "Computed 13-step provisional payroll run #52 for 6 employees ($35,640 gross)", changedAt: minsAgo(25) },
    { id: 902, entityName: "Attendance", action: "Created", changedBy: "Salman Khan (Lead MEP Engineer)", summary: "Punched in Morning Field Shift at 08:02 + logged 1.5h site overtime", changedAt: minsAgo(55) },
    { id: 903, entityName: "SalaryAdvance", action: "Approved", changedBy: "Danish Tariq (Dept Manager)", summary: "Approved $400 salary advance ADV-0302 for Mike Reynolds -> JV-ADV-0302", changedAt: minsAgo(110) },
    { id: 904, entityName: "LeaveRequest", action: "Approved", changedBy: "Zainab Malik (HR Manager)", summary: "Approved 1-day Paid Sick Leave for Fatima Noor (EMP-0105)", changedAt: minsAgo(160) },
    { id: 905, entityName: "FinalSettlement", action: "Finalized", changedBy: "Usman Raza (Payroll Officer)", summary: "Finalized EOS gratuity & leave encashment settlement EOS-0502 ($4,760)", changedAt: minsAgo(230) },
    { id: 906, entityName: "ErpIntegration", action: "Synced", changedBy: "Enterprise HRM Bridge", summary: "Posted balanced journal voucher JV-FZP-202611-051 (Dr = Cr = $34,920) to FzpERP", changedAt: minsAgo(320) },
    { id: 907, entityName: "EmployeeLoan", action: "Created", changedBy: "Usman Raza (Payroll Officer)", summary: "Issued 12-installment employee loan LOAN-0401 ($3,000) to Danish Tariq", changedAt: minsAgo(410) },
    { id: 908, entityName: "Employee", action: "Created", changedBy: "Zainab Malik (HR Manager)", summary: "Onboarded Mike Reynolds (EMP-0106 · Senior Commissioning Tech · Grade G3)", changedAt: minsAgo(520) },
  ];

  return {
    companyName: "Northstar Engineering Group",
    employees,
    attendance,
    leaves,
    payrollRuns,
    advances,
    loans,
    settlements,
    syncEvents,
    auditLogs,
  };
}

export const hrmMobileApi = {
  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem("hrm_mobile_token");
  },

  async request<T>(endpoint: string, method = "GET", body?: any): Promise<T> {
    let token = await this.getToken();
    const doFetch = (bearer: string | null) =>
      fetch(`${HRM_API_BASE_URL}${endpoint}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });

    let res = await doFetch(token);
    if (res.status === 401) {
      const refresh = await AsyncStorage.getItem("hrm_mobile_refresh");
      if (refresh) {
        try {
          const refRes = await fetch(`${HRM_API_BASE_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(refresh),
          });
          const refJson = await refRes.json().catch(() => null);
          if (refRes.ok && refJson?.data?.accessToken) {
            token = refJson.data.accessToken;
            await AsyncStorage.setItem("hrm_mobile_token", token || "");
            await AsyncStorage.setItem("hrm_mobile_token_at", String(Date.now()));
            if (refJson.data.refreshToken) {
              await AsyncStorage.setItem("hrm_mobile_refresh", refJson.data.refreshToken);
            }
            res = await doFetch(token);
          }
        } catch {
          /* fall through */
        }
      }
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok || json?.success === false) {
      const msg =
        json?.message ||
        (Array.isArray(json?.errors) && json.errors[0]) ||
        json?.error ||
        `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return (json?.data !== undefined ? json.data : json) as T;
  },

  async login(email: string, password: string) {
    return this.request<{
      userId: number;
      fullName: string;
      email: string;
      accessToken: string;
      refreshToken: string;
      expiresAt: string;
    }>("/auth/login", "POST", { email, password });
  },

  async register(payload: { fullName: string; email: string; password: string; confirmPassword: string }) {
    return this.request<any>("/auth/register", "POST", payload);
  },

  async forgotPassword(email: string) {
    return this.request<any>("/auth/forgot-password", "POST", { email });
  },

  async me() {
    return this.request<{
      userId: number;
      fullName: string;
      email: string;
      employeeId?: number | null;
      roles: string[];
      permissions: string[];
    }>("/auth/me");
  },
};
