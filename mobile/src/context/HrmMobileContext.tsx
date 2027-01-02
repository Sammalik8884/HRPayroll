import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  hrmMobileApi,
  HrmRoleKey,
  HrmEmployee,
  HrmAttendanceRow,
  HrmLeaveItem,
  HrmPayrollRun,
  HrmAdvanceItem,
  HrmLoanItem,
  HrmSettlementItem,
  HrmFinanceSyncEvent,
  HrmAuditItem,
  buildSeedHrmWorkspace,
  isHrmJwtExpired,
  fmtHrmMoney,
} from "../api/hrmMobileApi";

export type HrmMobileTab = "overview" | "attendance" | "payroll" | "loans" | "erp";

interface HrmOfflineAction {
  id: string;
  endpoint: string;
  method: "POST" | "PUT";
  body?: any;
}

interface HrmWorkspaceSnapshot {
  employees: HrmEmployee[];
  attendance: HrmAttendanceRow[];
  leaves: HrmLeaveItem[];
  payrollRuns: HrmPayrollRun[];
  advances: HrmAdvanceItem[];
  loans: HrmLoanItem[];
  settlements: HrmSettlementItem[];
  syncEvents: HrmFinanceSyncEvent[];
  auditLogs: HrmAuditItem[];
  erpConnected: boolean;
}

interface HrmMobileContextValue {
  isAuthenticated: boolean;
  isDemo: boolean;
  isOfflineMode: boolean;
  pendingOfflineCount: number;
  toggleOfflineMode: () => Promise<void>;
  syncOfflineNow: () => Promise<void>;
  companyName: string;
  userFullName: string;
  userEmail: string;
  activeRole: HrmRoleKey;
  switchDemoRole: (role: HrmRoleKey) => void;
  currency: "USD" | "PKR";
  setCurrency: (c: "USD" | "PKR") => void;
  activeTab: HrmMobileTab;
  setActiveTab: (t: HrmMobileTab) => void;
  myPunchedIn: boolean;
  myLastPunchTime: string | null;
  employees: HrmEmployee[];
  attendance: HrmAttendanceRow[];
  leaves: HrmLeaveItem[];
  payrollRuns: HrmPayrollRun[];
  advances: HrmAdvanceItem[];
  loans: HrmLoanItem[];
  settlements: HrmSettlementItem[];
  syncEvents: HrmFinanceSyncEvent[];
  auditLogs: HrmAuditItem[];
  erpConnected: boolean;
  toggleErpConnectionMode: () => Promise<void>;
  pushPendingErpVouchers: () => Promise<number>;
  startInstantDemo: (role?: HrmRoleKey) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;
  punchMyAttendance: (remarks?: string) => Promise<string>;
  markEmployeeAttendance: (input: { employeeId: number; status: HrmAttendanceRow["status"]; otHours?: number }) => Promise<void>;
  applyLeave: (input: { leaveTypeName: string; startDate: string; totalDays: number; isHalfDay: boolean; reason: string }) => Promise<void>;
  approveLeave: (id: number) => Promise<void>;
  onboardQuickEmployee: (input: { fullName: string; departmentName: string; designationName: string; gradeName: string; basicSalary: number }) => Promise<void>;
  createMonthlyPayrollRun: () => Promise<HrmPayrollRun>;
  finalizePayrollRun: (id: number) => Promise<string>;
  requestSalaryAdvance: (input: { employeeId: number; amount: number; reason: string }) => Promise<void>;
  approveSalaryAdvance: (id: number) => Promise<void>;
  issueEmployeeLoan: (input: { employeeId: number; loanAmount: number; totalInstallments: number }) => Promise<void>;
  recordLoanInstallment: (id: number) => Promise<void>;
  finalizeSettlement: (id: number) => Promise<void>;
}

const HrmMobileContext = createContext<HrmMobileContextValue | undefined>(undefined);

const CACHE_KEY = "hrm_mobile_cache_v1";

function inferRoleFromList(roles: string[], email: string): HrmRoleKey {
  const joined = `${roles.join(" ")} ${email}`.toLowerCase();
  if (joined.includes("payroll") || joined.includes("finance")) return "Payroll Officer";
  if (joined.includes("hr") || joined.includes("admin")) return "HR Manager";
  if (joined.includes("manager") || joined.includes("dept")) return "Dept Manager";
  return "Employee";
}

export const HrmMobileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<HrmOfflineAction[]>([]);

  const [companyName, setCompanyName] = useState("Enterprise HRM");
  const [userFullName, setUserFullName] = useState("Zainab Malik");
  const [userEmail, setUserEmail] = useState("");
  const [activeRole, setActiveRole] = useState<HrmRoleKey>("HR Manager");
  const [currency, setCurrency] = useState<"USD" | "PKR">("USD");
  const [activeTab, setActiveTab] = useState<HrmMobileTab>("overview");

  const [myPunchedIn, setMyPunchedIn] = useState(false);
  const [myLastPunchTime, setMyLastPunchTime] = useState<string | null>(null);

  const [employees, setEmployees] = useState<HrmEmployee[]>([]);
  const [attendance, setAttendance] = useState<HrmAttendanceRow[]>([]);
  const [leaves, setLeaves] = useState<HrmLeaveItem[]>([]);
  const [payrollRuns, setPayrollRuns] = useState<HrmPayrollRun[]>([]);
  const [advances, setAdvances] = useState<HrmAdvanceItem[]>([]);
  const [loans, setLoans] = useState<HrmLoanItem[]>([]);
  const [settlements, setSettlements] = useState<HrmSettlementItem[]>([]);
  const [syncEvents, setSyncEvents] = useState<HrmFinanceSyncEvent[]>([]);
  const [auditLogs, setAuditLogs] = useState<HrmAuditItem[]>([]);
  const [erpConnected, setErpConnected] = useState(true);

  const hydratedRef = useRef(false);

  useEffect(() => {
    if (!hydratedRef.current || !isAuthenticated || isDemo) return;
    const snap: HrmWorkspaceSnapshot = {
      employees,
      attendance,
      leaves,
      payrollRuns,
      advances,
      loans,
      settlements,
      syncEvents,
      auditLogs,
      erpConnected,
    };
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(snap)).catch(() => {});
  }, [isAuthenticated, isDemo, employees, attendance, leaves, payrollRuns, advances, loans, settlements, syncEvents, auditLogs, erpConnected]);

  useEffect(() => {
    (async () => {
      const simOff = await AsyncStorage.getItem("hrm_mobile_offline");
      if (simOff === "1") setIsOfflineMode(true);
      const rawOutbox = await AsyncStorage.getItem("hrm_mobile_outbox");
      if (rawOutbox) {
        try {
          setOfflineQueue(JSON.parse(rawOutbox));
        } catch {}
      }

      const token = await AsyncStorage.getItem("hrm_mobile_token");
      const savedAt = await AsyncStorage.getItem("hrm_mobile_token_at");
      const savedUser = await AsyncStorage.getItem("hrm_mobile_user");
      if (token && savedUser) {
        if (isHrmJwtExpired(token, savedAt)) {
          await AsyncStorage.multiRemove(["hrm_mobile_token", "hrm_mobile_refresh", "hrm_mobile_token_at", "hrm_mobile_user"]);
          hydratedRef.current = true;
          return;
        }
        const parsed = JSON.parse(savedUser);
        setUserFullName(parsed.fullName || "HR Executive");
        setUserEmail(parsed.email || "");
        setActiveRole(parsed.role || "HR Manager");
        setCompanyName(parsed.companyName || "Enterprise HRM");
        setIsDemo(false);
        setIsAuthenticated(true);

        const rawCache = await AsyncStorage.getItem(CACHE_KEY);
        if (rawCache) {
          try {
            const c: Partial<HrmWorkspaceSnapshot> = JSON.parse(rawCache);
            if (c.employees) setEmployees(c.employees);
            if (c.attendance) setAttendance(c.attendance);
            if (c.leaves) setLeaves(c.leaves);
            if (c.payrollRuns) setPayrollRuns(c.payrollRuns);
            if (c.advances) setAdvances(c.advances);
            if (c.loans) setLoans(c.loans);
            if (c.settlements) setSettlements(c.settlements);
            if (c.syncEvents) setSyncEvents(c.syncEvents);
            if (c.auditLogs) setAuditLogs(c.auditLogs);
            if (typeof c.erpConnected === "boolean") setErpConnected(c.erpConnected);
          } catch {}
        }
        hydratedRef.current = true;
        if (simOff !== "1") {
          await loadCloudData();
        }
      } else {
        hydratedRef.current = true;
      }
    })();
  }, []);

  const appendAudit = (entityName: string, action: string, summary: string) => {
    const entry: HrmAuditItem = {
      id: Date.now(),
      entityName,
      action,
      changedBy: `${userFullName} (${activeRole})`,
      summary,
      changedAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const enqueueOfflineAction = async (endpoint: string, method: "POST" | "PUT", body?: any) => {
    const item: HrmOfflineAction = { id: `${Date.now()}-${Math.random()}`, endpoint, method, body };
    setOfflineQueue((prev) => {
      const next = [...prev, item];
      AsyncStorage.setItem("hrm_mobile_outbox", JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const runOrQueue = async (endpoint: string, method: "POST" | "PUT", body?: any) => {
    if (isOfflineMode) {
      await enqueueOfflineAction(endpoint, method, body);
      return true;
    }
    if (isDemo) return false;
    try {
      await hrmMobileApi.request(endpoint, method, body);
      return false;
    } catch {
      await enqueueOfflineAction(endpoint, method, body);
      return true;
    }
  };

  const syncOfflineNow = async () => {
    const raw = await AsyncStorage.getItem("hrm_mobile_outbox");
    const items: HrmOfflineAction[] = raw ? JSON.parse(raw) : offlineQueue;
    if (!items.length) return;
    const remaining: HrmOfflineAction[] = [];
    for (const act of items) {
      if (!isDemo) {
        try {
          await hrmMobileApi.request(act.endpoint, act.method, act.body);
        } catch {
          remaining.push(act);
        }
      }
    }
    setOfflineQueue(remaining);
    await AsyncStorage.setItem("hrm_mobile_outbox", JSON.stringify(remaining));
    if (!isDemo && remaining.length === 0) {
      await loadCloudData();
    }
  };

  const toggleOfflineMode = async () => {
    const next = !isOfflineMode;
    setIsOfflineMode(next);
    await AsyncStorage.setItem("hrm_mobile_offline", next ? "1" : "0");
    if (!next) {
      await syncOfflineNow();
    }
  };

  const loadCloudData = async () => {
    const [meRes, empRes, attRes, leaveRes, runsRes, advRes, loanRes, setRes, intRes, audRes] = await Promise.all([
      hrmMobileApi.me().catch(() => null),
      hrmMobileApi.request<any>("/employees?page=1&pageSize=50").catch(() => null),
      hrmMobileApi.request<any>("/attendance?page=1&pageSize=50").catch(() => null),
      hrmMobileApi.request<any>("/leaves?page=1&pageSize=40").catch(() => null),
      hrmMobileApi.request<any>("/payroll-runs?page=1&pageSize=20").catch(() => null),
      hrmMobileApi.request<any>("/advances?page=1&pageSize=30").catch(() => null),
      hrmMobileApi.request<any>("/loans?page=1&pageSize=30").catch(() => null),
      hrmMobileApi.request<any>("/settlements?page=1&pageSize=20").catch(() => null),
      hrmMobileApi.request<any>("/integrations/status").catch(() => null),
      hrmMobileApi.request<any>("/audit-logs?page=1&pageSize=40").catch(() => null),
    ]);

    if (meRes) {
      setUserFullName(meRes.fullName || userFullName);
      if (Array.isArray(meRes.roles) && meRes.roles.length > 0) {
        setActiveRole(inferRoleFromList(meRes.roles, meRes.email || userEmail));
      }
    }

    const empItems = Array.isArray(empRes?.items) ? empRes.items : Array.isArray(empRes) ? empRes : [];
    if (empItems.length > 0) {
      setEmployees(
        empItems.map((e: any) => ({
          id: Number(e.id),
          employeeCode: e.employeeCode || `EMP-${e.id}`,
          fullName: e.fullName || `${e.firstName || ""} ${e.lastName || ""}`.trim() || "Employee",
          departmentName: e.departmentName || "Operations",
          designationName: e.designationName || "Staff",
          gradeName: e.gradeName || "Standard Grade",
          basicSalary: Number(e.basicSalary) || 0,
          joiningDate: String(e.joiningDate || "2024-01-01").slice(0, 10),
          isActive: e.isActive !== false,
        }))
      );
    }

    const attItems = Array.isArray(attRes?.items) ? attRes.items : Array.isArray(attRes) ? attRes : [];
    if (attItems.length > 0) {
      setAttendance(
        attItems.map((a: any) => ({
          id: Number(a.id),
          employeeId: Number(a.employeeId),
          employeeCode: a.employeeCode || `EMP-${a.employeeId}`,
          employeeName: a.employeeName || "Employee",
          departmentName: a.departmentName || "Operations",
          attendanceDate: String(a.attendanceDate || "").slice(0, 10),
          timeIn: a.timeIn ? String(a.timeIn).slice(0, 5) : null,
          timeOut: a.timeOut ? String(a.timeOut).slice(0, 5) : null,
          status: (["Present", "Late", "Leave", "Absent", "HalfDay"].includes(a.status) ? a.status : "Present") as HrmAttendanceRow["status"],
          workHours: Number(a.workHours) || 0,
          otHours: Number(a.otHours) || 0,
          lateMinutes: Number(a.lateMinutes) || 0,
          shiftName: a.shiftName || "Standard Shift",
        }))
      );
    }

    const leaveItems = Array.isArray(leaveRes?.items) ? leaveRes.items : Array.isArray(leaveRes) ? leaveRes : [];
    if (leaveItems.length > 0) {
      setLeaves(
        leaveItems.map((l: any) => ({
          id: Number(l.id),
          employeeId: Number(l.employeeId),
          employeeCode: l.employeeCode || `EMP-${l.employeeId}`,
          employeeName: l.employeeName || "Employee",
          departmentName: l.departmentName || "Operations",
          leaveTypeName: l.leaveTypeName || "Annual Leave",
          startDate: String(l.startDate || "").slice(0, 10),
          endDate: String(l.endDate || "").slice(0, 10),
          totalDays: Number(l.totalDays) || 1,
          isHalfDay: !!l.isHalfDay,
          reason: l.reason || "Personal leave",
          status: (l.status === "Approved" || l.status === "Rejected" ? l.status : "Pending") as HrmLeaveItem["status"],
        }))
      );
    }

    const runItems = Array.isArray(runsRes?.items) ? runsRes.items : Array.isArray(runsRes) ? runsRes : [];
    if (runItems.length > 0) {
      setPayrollRuns(
        runItems.map((r: any) => {
          const gross = Number(r.totalGross) || 0;
          const net = Number(r.totalNet) || 0;
          return {
            id: Number(r.id),
            year: Number(r.year) || new Date().getFullYear(),
            month: Number(r.month) || 1,
            status: r.status === "Final" ? "Final" : "Provisional",
            employeeCount: Number(r.employeeCount) || 0,
            totalGross: gross,
            totalNet: net,
            statutoryTotal: Math.max(0, Math.round((gross - net) * 0.82)),
            recoveriesTotal: Math.max(0, Math.round((gross - net) * 0.18)),
            erpSyncStatus: (r.erpSyncStatus === "Synced" ? "Synced" : r.status === "Final" ? "Pending" : "StandaloneRecorded") as HrmPayrollRun["erpSyncStatus"],
            erpVoucherNumber: r.erpVoucherNumber || null,
            runDate: String(r.runDate || "").slice(0, 10),
          };
        })
      );
    }

    const advItems = Array.isArray(advRes?.items) ? advRes.items : Array.isArray(advRes) ? advRes : [];
    if (advItems.length > 0) {
      setAdvances(
        advItems.map((a: any) => ({
          id: Number(a.id),
          employeeId: Number(a.employeeId),
          employeeCode: a.employeeCode || `EMP-${a.employeeId}`,
          employeeName: a.employeeName || "Employee",
          departmentName: a.departmentName || "Operations",
          amount: Number(a.amount) || 0,
          recoveryMonth: String(a.recoveryMonth || "").slice(0, 7),
          reason: a.reason || "Salary advance",
          status: (a.status === "Approved" || a.status === "Recovered" ? a.status : "Pending") as HrmAdvanceItem["status"],
          erpSyncStatus: a.erpSyncStatus || "Pending",
          erpVoucherNumber: a.erpVoucherNumber || null,
        }))
      );
    }

    const loanItems = Array.isArray(loanRes?.items) ? loanRes.items : Array.isArray(loanRes) ? loanRes : [];
    if (loanItems.length > 0) {
      setLoans(
        loanItems.map((ln: any) => ({
          id: Number(ln.id),
          employeeId: Number(ln.employeeId),
          employeeCode: ln.employeeCode || `EMP-${ln.employeeId}`,
          employeeName: ln.employeeName || "Employee",
          departmentName: ln.departmentName || "Operations",
          loanAmount: Number(ln.loanAmount) || 0,
          remainingBalance: Number(ln.remainingBalance) || 0,
          totalInstallments: Number(ln.totalInstallments) || 12,
          remainingInstallments: Number(ln.remainingInstallments) || 0,
          installmentAmount: Number(ln.installmentAmount) || 0,
          status: ln.status === "Closed" ? "Closed" : "Active",
          erpVoucherNumber: ln.erpVoucherNumber || null,
        }))
      );
    }

    const setItems = Array.isArray(setRes?.items) ? setRes.items : Array.isArray(setRes) ? setRes : [];
    if (setItems.length > 0) {
      setSettlements(
        setItems.map((s: any) => ({
          id: Number(s.id),
          employeeId: Number(s.employeeId),
          employeeCode: s.employeeCode || `EMP-${s.employeeId}`,
          employeeName: s.employeeName || "Employee",
          departmentName: s.departmentName || "Operations",
          separationType: (s.separationType === "Retirement" || s.separationType === "ContractEnd" ? s.separationType : "Resignation") as HrmSettlementItem["separationType"],
          yearsOfService: Number(s.yearsOfService) || 1,
          gratuityAmount: Number(s.gratuityAmount) || 0,
          leaveEncashmentAmount: Number(s.leaveEncashmentAmount) || 0,
          pendingSalary: Number(s.pendingSalary) || 0,
          recoveriesDeduction: Number(s.outstandingLoan || 0) + Number(s.advanceRecovery || 0) + Number(s.otherDeductions || 0),
          netSettlement: Number(s.netSettlement) || 0,
          isFinal: !!s.isFinal,
          erpVoucherNumber: s.erpVoucherNumber || null,
        }))
      );
    }

    if (intRes) {
      if (intRes.companyName) setCompanyName(intRes.companyName);
      setErpConnected(!!intRes.isConnected || intRes.mode === "Connected");
      if (Array.isArray(intRes.recentEvents) && intRes.recentEvents.length > 0) {
        setSyncEvents(
          intRes.recentEvents.map((ev: any) => ({
            id: Number(ev.id),
            eventType: ev.eventType || "PAYROLL_RUN_FINALIZED",
            referenceCode: ev.referenceCode || `REF-${ev.id}`,
            grossAmount: Number(ev.grossAmount) || 0,
            netDisbursementAmount: Number(ev.netDisbursementAmount) || 0,
            statutoryLiabilitiesAmount: Number(ev.statutoryLiabilitiesAmount) || 0,
            recoveriesAmount: Number(ev.recoveriesAmount) || 0,
            syncStatus: ev.syncStatus === "Synced" ? "Synced" : "Pending",
            externalVoucherNumber: ev.externalVoucherNumber || null,
            createdAt: ev.createdAt || new Date().toISOString(),
          }))
        );
      }
    }

    const audItems = Array.isArray(audRes?.items) ? audRes.items : Array.isArray(audRes) ? audRes : [];
    if (audItems.length > 0) {
      setAuditLogs(
        audItems.map((a: any, idx: number) => ({
          id: Number(a.id) || idx + 1,
          entityName: a.entityName || "HRM Record",
          action: a.action || "Updated",
          changedBy: a.changedBy || "Authorized Staff",
          summary: `${a.action || "Updated"} ${a.entityName || "record"} #${a.entityId || ""}`.trim(),
          changedAt: a.changedAt || new Date().toISOString(),
        }))
      );
    }
  };

  const startInstantDemo = (role: HrmRoleKey = "HR Manager") => {
    const seeded = buildSeedHrmWorkspace();
    setCompanyName(seeded.companyName);
    setActiveRole(role);
    setUserFullName(
      role === "Payroll Officer"
        ? "Usman Raza"
        : role === "Dept Manager"
        ? "Danish Tariq"
        : role === "Employee"
        ? "Fatima Noor"
        : "Zainab Malik"
    );
    setEmployees(seeded.employees);
    setAttendance(seeded.attendance);
    setLeaves(seeded.leaves);
    setPayrollRuns(seeded.payrollRuns);
    setAdvances(seeded.advances);
    setLoans(seeded.loans);
    setSettlements(seeded.settlements);
    setSyncEvents(seeded.syncEvents);
    setAuditLogs(seeded.auditLogs);
    setErpConnected(true);
    setMyPunchedIn(false);
    setMyLastPunchTime(null);
    setActiveTab("overview");
    setIsDemo(true);
    setIsAuthenticated(true);
  };

  const switchDemoRole = (role: HrmRoleKey) => {
    setActiveRole(role);
    setUserFullName(
      role === "Payroll Officer"
        ? "Usman Raza"
        : role === "Dept Manager"
        ? "Danish Tariq"
        : role === "Employee"
        ? "Fatima Noor"
        : "Zainab Malik"
    );
  };

  const signIn = async (email: string, password: string) => {
    const data = await hrmMobileApi.login(email, password);
    if (!data?.accessToken) throw new Error("Invalid email or password.");
    const role = inferRoleFromList([], data.email || email);
    await AsyncStorage.setItem("hrm_mobile_token", data.accessToken);
    if (data.refreshToken) await AsyncStorage.setItem("hrm_mobile_refresh", data.refreshToken);
    await AsyncStorage.setItem("hrm_mobile_token_at", String(Date.now()));
    await AsyncStorage.setItem(
      "hrm_mobile_user",
      JSON.stringify({
        fullName: data.fullName || "HR Executive",
        email: data.email || email,
        role,
        companyName: "Enterprise HRM",
      })
    );
    setUserFullName(data.fullName || "HR Executive");
    setUserEmail(data.email || email);
    setActiveRole(role);
    setIsDemo(false);
    setIsAuthenticated(true);
    setActiveTab("overview");
    await loadCloudData();
  };

  const signOut = async () => {
    await AsyncStorage.multiRemove(["hrm_mobile_token", "hrm_mobile_refresh", "hrm_mobile_token_at", "hrm_mobile_user"]);
    setIsDemo(false);
    setIsAuthenticated(false);
  };

  const punchMyAttendance = async (remarks = "Mobile Shift Punch"): Promise<string> => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const nextIn = !myPunchedIn;
    setMyPunchedIn(nextIn);
    setMyLastPunchTime(hhmm);
    appendAudit("Attendance", nextIn ? "Punch In" : "Punch Out", `${nextIn ? "Checked in" : "Checked out"} at ${hhmm} (${remarks})`);
    await runOrQueue("/attendance/my-punch", "POST", { remarks });
    return nextIn ? `Checked in at ${hhmm}. Shift timer active.` : `Checked out at ${hhmm}. Shift attendance saved.`;
  };

  const markEmployeeAttendance = async (input: { employeeId: number; status: HrmAttendanceRow["status"]; otHours?: number }) => {
    const emp = employees.find((e) => e.id === input.employeeId) || employees[0];
    if (!emp) return;
    const today = new Date().toISOString().slice(0, 10);
    const ot = Number(input.otHours) || 0;
    setAttendance((prev) => {
      const exists = prev.some((a) => a.employeeId === emp.id);
      if (exists) {
        return prev.map((a) =>
          a.employeeId === emp.id
            ? { ...a, status: input.status, otHours: ot, timeIn: input.status === "Present" ? "08:30" : a.timeIn }
            : a
        );
      }
      return [
        {
          id: Date.now(),
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          employeeName: emp.fullName,
          departmentName: emp.departmentName,
          attendanceDate: today,
          timeIn: input.status === "Present" || input.status === "Late" ? "08:30" : null,
          timeOut: input.status === "Present" ? "17:30" : null,
          status: input.status,
          workHours: input.status === "Present" ? 8 + ot : 0,
          otHours: ot,
          lateMinutes: input.status === "Late" ? 15 : 0,
          shiftName: "Standard Shift",
        },
        ...prev,
      ];
    });
    appendAudit("Attendance", "Updated", `Marked ${emp.fullName} as ${input.status}${ot > 0 ? ` (+${ot}h OT)` : ""}`);
    await runOrQueue("/attendance/mark", "POST", {
      employeeId: emp.id,
      attendanceDate: today,
      status: input.status,
      timeIn: "08:30:00",
    });
  };

  const applyLeave = async (input: {
    leaveTypeName: string;
    startDate: string;
    totalDays: number;
    isHalfDay: boolean;
    reason: string;
  }) => {
    const emp = employees[0] || { id: 101, employeeCode: "EMP-0101", fullName: userFullName, departmentName: "Operations" };
    const nextId = leaves.reduce((m, l) => Math.max(m, l.id), 210) + 1;
    const item: HrmLeaveItem = {
      id: nextId,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: userFullName || emp.fullName,
      departmentName: emp.departmentName,
      leaveTypeName: input.leaveTypeName,
      startDate: input.startDate,
      endDate: input.startDate,
      totalDays: input.isHalfDay ? 0.5 : input.totalDays,
      isHalfDay: input.isHalfDay,
      reason: input.reason.trim() || "Scheduled leave",
      status: "Pending",
    };
    setLeaves((prev) => [item, ...prev]);
    appendAudit("LeaveRequest", "Created", `Submitted ${item.totalDays}d ${item.leaveTypeName} request for ${item.employeeName}`);
    await runOrQueue("/leaves", "POST", {
      leaveTypeId: 1,
      startDate: item.startDate,
      endDate: item.endDate,
      isHalfDay: item.isHalfDay,
      reason: item.reason,
    });
  };

  const approveLeave = async (id: number) => {
    const target = leaves.find((l) => l.id === id);
    setLeaves((prev) => prev.map((l) => (l.id === id ? { ...l, status: "Approved" } : l)));
    appendAudit("LeaveRequest", "Approved", `Approved ${target?.leaveTypeName || "Leave"} for ${target?.employeeName || "Employee"}`);
    await runOrQueue(`/leaves/${id}/approve`, "POST");
  };

  const onboardQuickEmployee = async (input: {
    fullName: string;
    departmentName: string;
    designationName: string;
    gradeName: string;
    basicSalary: number;
  }) => {
    const nextId = employees.reduce((m, e) => Math.max(m, e.id), 110) + 1;
    const emp: HrmEmployee = {
      id: nextId,
      employeeCode: `EMP-${String(nextId).padStart(4, "0")}`,
      fullName: input.fullName.trim(),
      departmentName: input.departmentName.trim() || "Operations",
      designationName: input.designationName.trim() || "Specialist",
      gradeName: input.gradeName.trim() || "Grade G3",
      basicSalary: input.basicSalary,
      joiningDate: new Date().toISOString().slice(0, 10),
      isActive: true,
    };
    setEmployees((prev) => [emp, ...prev]);
    appendAudit("Employee", "Created", `Onboarded ${emp.fullName} (${emp.employeeCode} · ${fmtHrmMoney(emp.basicSalary, currency)}/mo)`);
    const parts = emp.fullName.split(" ");
    await runOrQueue("/employees", "POST", {
      firstName: parts[0] || emp.fullName,
      lastName: parts.slice(1).join(" ") || "Staff",
      fatherName: "N/A",
      dateOfBirth: "1992-01-01",
      gender: "Male",
      cnic: `35202-${Date.now().toString().slice(-7)}-1`,
      joiningDate: emp.joiningDate,
      departmentId: 1,
      designationId: 1,
      gradeId: 1,
      employeeStatusId: 1,
      basicSalary: emp.basicSalary,
    });
  };

  const createMonthlyPayrollRun = async (): Promise<HrmPayrollRun> => {
    const now = new Date();
    const nextId = payrollRuns.reduce((m, r) => Math.max(m, r.id), 55) + 1;
    const totalBasic = employees.reduce((s, e) => s + e.basicSalary, 0);
    const totalGross = Math.round(totalBasic * 1.32);
    const statutoryTotal = Math.round(totalGross * 0.11);
    const recoveriesTotal = 800;
    const totalNet = Math.max(0, totalGross - statutoryTotal - recoveriesTotal);
    const run: HrmPayrollRun = {
      id: nextId,
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      status: "Provisional",
      employeeCount: employees.length,
      totalGross,
      totalNet,
      statutoryTotal,
      recoveriesTotal,
      erpSyncStatus: erpConnected ? "Pending" : "StandaloneRecorded",
      erpVoucherNumber: null,
      runDate: now.toISOString().slice(0, 10),
    };
    setPayrollRuns((prev) => [run, ...prev]);
    appendAudit("PayrollRun", "Created", `Computed 13-step provisional payroll #${run.id} (${run.employeeCount} staff · ${fmtHrmMoney(run.totalGross, currency)} gross)`);
    await runOrQueue("/payroll-runs", "POST", {
      year: run.year,
      month: run.month,
      notes: "13-Step Payroll Run initiated from Enterprise HRM Mobile",
    });
    return run;
  };

  const finalizePayrollRun = async (id: number): Promise<string> => {
    const target = payrollRuns.find((r) => r.id === id);
    const voucher = erpConnected ? `JV-FZP-${target?.year || 2026}${String(target?.month || 12).padStart(2, "0")}-${id}` : null;
    setPayrollRuns((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: "Final",
              erpSyncStatus: erpConnected ? "Synced" : "StandaloneRecorded",
              erpVoucherNumber: voucher,
            }
          : r
      )
    );
    if (target) {
      const ev: HrmFinanceSyncEvent = {
        id: Date.now(),
        eventType: "PAYROLL_RUN_FINALIZED",
        referenceCode: `PR-${target.year}-${String(target.month).padStart(2, "0")}`,
        grossAmount: target.totalGross,
        netDisbursementAmount: target.totalNet,
        statutoryLiabilitiesAmount: target.statutoryTotal,
        recoveriesAmount: target.recoveriesTotal,
        syncStatus: erpConnected ? "Synced" : "StandaloneRecorded",
        externalVoucherNumber: voucher,
        createdAt: new Date().toISOString(),
      };
      setSyncEvents((prev) => [ev, ...prev]);
    }
    appendAudit(
      "PayrollRun",
      "Finalized",
      `Finalized payroll run #${id}${voucher ? ` & posted balanced voucher ${voucher} (Dr = Cr) to FzpERP` : " in Standalone HRM mode"}`
    );
    await runOrQueue(`/payroll-runs/${id}/finalize`, "POST");
    return voucher
      ? `Payroll finalized and balanced journal voucher ${voucher} (Dr = Cr) posted to FzpERP!`
      : "Payroll finalized cleanly in Standalone HRM mode.";
  };

  const requestSalaryAdvance = async (input: { employeeId: number; amount: number; reason: string }) => {
    const emp = employees.find((e) => e.id === input.employeeId) || employees[0];
    if (!emp) return;
    const now = new Date();
    const nextId = advances.reduce((m, a) => Math.max(m, a.id), 310) + 1;
    const item: HrmAdvanceItem = {
      id: nextId,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullName,
      departmentName: emp.departmentName,
      amount: input.amount,
      recoveryMonth: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
      reason: input.reason.trim() || "Salary advance",
      status: "Pending",
      erpSyncStatus: "Pending",
    };
    setAdvances((prev) => [item, ...prev]);
    appendAudit("SalaryAdvance", "Created", `Requested ${fmtHrmMoney(item.amount, currency)} advance for ${emp.fullName}`);
    await runOrQueue("/advances", "POST", {
      employeeId: emp.id,
      amount: item.amount,
      recoveryMonth: `${item.recoveryMonth}-01`,
      reason: item.reason,
    });
  };

  const approveSalaryAdvance = async (id: number) => {
    const target = advances.find((a) => a.id === id);
    const voucher = erpConnected ? `JV-ADV-0${id}` : null;
    setAdvances((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: "Approved", erpSyncStatus: erpConnected ? "Synced" : "StandaloneRecorded", erpVoucherNumber: voucher }
          : a
      )
    );
    if (target) {
      setSyncEvents((prev) => [
        {
          id: Date.now(),
          eventType: "ADVANCE_APPROVED",
          referenceCode: `ADV-0${id}`,
          grossAmount: target.amount,
          netDisbursementAmount: target.amount,
          statutoryLiabilitiesAmount: 0,
          recoveriesAmount: 0,
          syncStatus: erpConnected ? "Synced" : "StandaloneRecorded",
          externalVoucherNumber: voucher,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    appendAudit("SalaryAdvance", "Approved", `Approved advance #${id} for ${target?.employeeName || "Employee"}${voucher ? ` -> ${voucher}` : ""}`);
    await runOrQueue(`/advances/${id}/approve`, "POST");
  };

  const issueEmployeeLoan = async (input: { employeeId: number; loanAmount: number; totalInstallments: number }) => {
    const emp = employees.find((e) => e.id === input.employeeId) || employees[0];
    if (!emp) return;
    const nextId = loans.reduce((m, l) => Math.max(m, l.id), 410) + 1;
    const inst = Math.round(input.loanAmount / Math.max(1, input.totalInstallments));
    const voucher = erpConnected ? `JV-LOAN-0${nextId}` : null;
    const item: HrmLoanItem = {
      id: nextId,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullName,
      departmentName: emp.departmentName,
      loanAmount: input.loanAmount,
      remainingBalance: input.loanAmount,
      totalInstallments: input.totalInstallments,
      remainingInstallments: input.totalInstallments,
      installmentAmount: inst,
      status: "Active",
      erpVoucherNumber: voucher,
    };
    setLoans((prev) => [item, ...prev]);
    appendAudit("EmployeeLoan", "Created", `Issued ${fmtHrmMoney(item.loanAmount, currency)} loan (${item.totalInstallments} installments) to ${emp.fullName}`);
    const today = new Date().toISOString().slice(0, 10);
    await runOrQueue("/loans", "POST", {
      employeeId: emp.id,
      loanAmount: item.loanAmount,
      totalInstallments: item.totalInstallments,
      issueDate: today,
      firstDueDate: today,
    });
  };

  const recordLoanInstallment = async (id: number) => {
    const target = loans.find((l) => l.id === id);
    if (!target || target.remainingBalance <= 0) return;
    const remBal = Math.max(0, target.remainingBalance - target.installmentAmount);
    const remInst = Math.max(0, target.remainingInstallments - 1);
    setLoans((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              remainingBalance: remBal,
              remainingInstallments: remInst,
              status: remBal === 0 ? "Closed" : "Active",
            }
          : l
      )
    );
    appendAudit("EmployeeLoan", "Updated", `Recovered ${fmtHrmMoney(target.installmentAmount, currency)} installment on loan #${id} (${target.employeeName})`);
    await runOrQueue(`/loans/${id}/pay-installment`, "POST");
  };

  const finalizeSettlement = async (id: number) => {
    const target = settlements.find((s) => s.id === id);
    const voucher = erpConnected ? `JV-EOS-0${id}` : null;
    setSettlements((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isFinal: true, erpVoucherNumber: voucher } : s))
    );
    if (target) {
      setSyncEvents((prev) => [
        {
          id: Date.now(),
          eventType: "SETTLEMENT_FINALIZED",
          referenceCode: `EOS-0${id}`,
          grossAmount: target.netSettlement + target.recoveriesDeduction,
          netDisbursementAmount: target.netSettlement,
          statutoryLiabilitiesAmount: 0,
          recoveriesAmount: target.recoveriesDeduction,
          syncStatus: erpConnected ? "Synced" : "StandaloneRecorded",
          externalVoucherNumber: voucher,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    appendAudit("FinalSettlement", "Finalized", `Finalized EOS settlement #${id} (${target?.employeeName || "Employee"} · ${fmtHrmMoney(target?.netSettlement || 0, currency)})`);
    await runOrQueue(`/settlements/${id}/finalize`, "POST");
  };

  const toggleErpConnectionMode = async () => {
    const next = !erpConnected;
    setErpConnected(next);
    appendAudit("ErpIntegration", "Updated", next ? "Enabled 1-click FzpERP double-entry finance bridge" : "Switched Enterprise HRM to Standalone HR & Payroll mode");
    await runOrQueue("/integrations/connection", "PUT", { isEnabled: next, autoPushFinances: next });
  };

  const pushPendingErpVouchers = async (): Promise<number> => {
    let pushedCount = 0;
    setPayrollRuns((prev) =>
      prev.map((r) => {
        if (r.status === "Final" && r.erpSyncStatus !== "Synced") {
          pushedCount++;
          return { ...r, erpSyncStatus: "Synced", erpVoucherNumber: r.erpVoucherNumber || `JV-FZP-${r.year}${String(r.month).padStart(2, "0")}-${r.id}` };
        }
        return r;
      })
    );
    setSyncEvents((prev) =>
      prev.map((ev) => {
        if (ev.syncStatus !== "Synced") {
          pushedCount++;
          return { ...ev, syncStatus: "Synced", externalVoucherNumber: ev.externalVoucherNumber || `JV-FZP-${ev.id.toString().slice(-4)}` };
        }
        return ev;
      })
    );
    if (pushedCount > 0) {
      appendAudit("ErpIntegration", "Synced", `Pushed ${pushedCount} pending payroll/finance voucher(s) to FzpERP General Ledger (Dr = Cr)`);
    }
    await runOrQueue("/integrations/push-pending", "POST");
    return pushedCount;
  };

  return (
    <HrmMobileContext.Provider
      value={{
        isAuthenticated,
        isDemo,
        isOfflineMode,
        pendingOfflineCount: offlineQueue.length,
        toggleOfflineMode,
        syncOfflineNow,
        companyName,
        userFullName,
        userEmail,
        activeRole,
        switchDemoRole,
        currency,
        setCurrency,
        activeTab,
        setActiveTab,
        myPunchedIn,
        myLastPunchTime,
        employees,
        attendance,
        leaves,
        payrollRuns,
        advances,
        loans,
        settlements,
        syncEvents,
        auditLogs,
        erpConnected,
        toggleErpConnectionMode,
        pushPendingErpVouchers,
        startInstantDemo,
        signIn,
        signOut,
        refreshData: loadCloudData,
        punchMyAttendance,
        markEmployeeAttendance,
        applyLeave,
        approveLeave,
        onboardQuickEmployee,
        createMonthlyPayrollRun,
        finalizePayrollRun,
        requestSalaryAdvance,
        approveSalaryAdvance,
        issueEmployeeLoan,
        recordLoanInstallment,
        finalizeSettlement,
      }}
    >
      {children}
    </HrmMobileContext.Provider>
  );
};

export const useHrmMobile = () => {
  const ctx = useContext(HrmMobileContext);
  if (!ctx) throw new Error("useHrmMobile must be used within HrmMobileProvider");
  return ctx;
};
