import React, { useState, useMemo } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Linking, Alert } from "react-native";
import { COLORS } from "../theme/colors";
import { useHrmMobile } from "../context/HrmMobileContext";
import {
  fmtHrmMoney,
  HRM_DEMO_ROLES,
  HRM_INTERNATIONAL_PLANS,
  ERP_PORTAL_URL,
} from "../api/hrmMobileApi";

type SubView = "cockpit" | "people" | "audit" | "plans";

export const ExecutivePeopleScreen: React.FC = () => {
  const {
    isDemo,
    activeRole,
    switchDemoRole,
    userFullName,
    employees,
    attendance,
    leaves,
    payrollRuns,
    advances,
    auditLogs,
    erpConnected,
    currency,
    setCurrency,
    myPunchedIn,
    myLastPunchTime,
    punchMyAttendance,
    onboardQuickEmployee,
    setActiveTab,
  } = useHrmMobile();

  const [sub, setSub] = useState<SubView>("cockpit");

  // People directory state
  const [empSearch, setEmpSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDept, setNewDept] = useState("Field Engineering");
  const [newDesig, setNewDesig] = useState("Site Engineer");
  const [newGrade, setNewGrade] = useState("Grade G3");
  const [newSalary, setNewSalary] = useState("4200");

  // Paginated Audit state
  const [auditFilter, setAuditFilter] = useState<"All" | "PayrollRun" | "Attendance" | "LeaveRequest">("All");
  const [auditPage, setAuditPage] = useState(1);
  const AUDIT_PAGE_SIZE = 5;

  // International Plans state
  const [annualBilling, setAnnualBilling] = useState(true);

  const presentCount = attendance.filter((a) => a.status === "Present" || a.status === "Late").length;
  const pendingLeaves = leaves.filter((l) => l.status === "Pending").length;
  const pendingAdvances = advances.filter((a) => a.status === "Pending").length;
  const latestRun = payrollRuns[0];
  const topPerformer = useMemo(() => {
    if (!attendance.length) return null;
    return [...attendance].sort((a, b) => (b.workHours + b.otHours) - (a.workHours + a.otHours))[0];
  }, [attendance]);

  const departments = useMemo(() => {
    const set = new Set<string>(["All"]);
    employees.forEach((e) => set.add(e.departmentName));
    return Array.from(set).slice(0, 6);
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (deptFilter !== "All" && e.departmentName !== deptFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        e.designationName.toLowerCase().includes(q) ||
        e.departmentName.toLowerCase().includes(q)
      );
    });
  }, [employees, deptFilter, empSearch]);

  const filteredAudit = useMemo(() => {
    return auditLogs.filter((a) => (auditFilter === "All" ? true : a.entityName === auditFilter));
  }, [auditLogs, auditFilter]);

  const totalAuditPages = Math.max(1, Math.ceil(filteredAudit.length / AUDIT_PAGE_SIZE));
  const safeAuditPage = Math.min(auditPage, totalAuditPages);
  const pagedAudit = filteredAudit.slice((safeAuditPage - 1) * AUDIT_PAGE_SIZE, safeAuditPage * AUDIT_PAGE_SIZE);

  const handleOnboard = async () => {
    const sal = parseFloat(newSalary);
    if (!newName.trim() || !(sal > 0)) {
      Alert.alert("Missing Details", "Enter the employee full name and monthly basic salary.");
      return;
    }
    await onboardQuickEmployee({
      fullName: newName,
      departmentName: newDept,
      designationName: newDesig,
      gradeName: newGrade,
      basicSalary: sal,
    });
    setNewName("");
    setShowAddEmp(false);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.subRow}>
        {[
          { key: "cockpit" as const, label: "Overview" },
          { key: "people" as const, label: `People (${employees.length})` },
          { key: "audit" as const, label: "Audit Log" },
          { key: "plans" as const, label: "Plans" },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.subBtn, sub === t.key && styles.subBtnActive]}
            onPress={() => setSub(t.key)}
          >
            <Text style={[styles.subTxt, sub === t.key && { color: "#FFFFFF" }]} numberOfLines={1}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {sub === "cockpit" && (
        <>
          {isDemo && (
            <View style={styles.roleBar}>
              <View style={[styles.cardTopRow, { marginBottom: 6 }]}>
                <Text style={[styles.roleBarLbl, { marginBottom: 0 }]}>1-Tap Role Switcher ({userFullName}):</Text>
                <TouchableOpacity
                  style={[styles.rolePill, { height: 28, backgroundColor: COLORS.navySoft, borderColor: COLORS.navyBorder }]}
                  onPress={() => setCurrency(currency === "USD" ? "PKR" : "USD")}
                >
                  <Text style={[styles.rolePillTxt, { color: COLORS.navy }]}>Currency: {currency}</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {HRM_DEMO_ROLES.map((r) => {
                  const sel = activeRole === r.role;
                  return (
                    <TouchableOpacity
                      key={r.role}
                      style={[styles.rolePill, sel && styles.rolePillActive]}
                      onPress={() => switchDemoRole(r.role)}
                    >
                      <Text style={[styles.rolePillTxt, sel && { color: "#FFFFFF" }]}>{r.role}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* 1-Tap Mobile Shift Punch Card */}
          <View style={[styles.punchCard, myPunchedIn && styles.punchCardActive]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.kicker, { color: myPunchedIn ? COLORS.green : COLORS.navy }]}>
                {myPunchedIn ? "SHIFT TIMER ACTIVE" : "1-TAP MOBILE SHIFT PUNCH"}
              </Text>
              <Text style={styles.punchTitle} numberOfLines={1}>
                {myPunchedIn ? `Checked In at ${myLastPunchTime}` : `Ready to Check In, ${userFullName.split(" ")[0]}`}
              </Text>
              <Text style={styles.punchSub} numberOfLines={1}>
                {myLastPunchTime && !myPunchedIn ? `Last punch recorded at ${myLastPunchTime}` : "Logs field or office shift attendance instantly."}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.punchBtn, myPunchedIn && { backgroundColor: COLORS.orange }]}
              onPress={async () => {
                const msg = await punchMyAttendance("Mobile Shift Check");
                Alert.alert("Shift Attendance", msg);
              }}
            >
              <Text style={styles.punchBtnTxt}>{myPunchedIn ? "Check Out" : "Check In"}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.kpiGrid}>
            <TouchableOpacity style={styles.kpiCard} onPress={() => setSub("people")}>
              <Text style={styles.kpiLbl}>ACTIVE ROSTER</Text>
              <Text style={[styles.kpiVal, { color: COLORS.navy }]}>{employees.length} Staff</Text>
              <Text style={styles.kpiSub}>360° profiles &amp; grades</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.kpiCard} onPress={() => setActiveTab("attendance")}>
              <Text style={styles.kpiLbl}>PRESENT TODAY</Text>
              <Text style={[styles.kpiVal, { color: COLORS.green }]}>
                {presentCount}/{employees.length}
              </Text>
              <Text style={styles.kpiSub}>Shifts &amp; overtime tracked</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.kpiCard} onPress={() => setActiveTab("attendance")}>
              <Text style={styles.kpiLbl}>PENDING APPROVALS</Text>
              <Text style={[styles.kpiVal, { color: pendingLeaves + pendingAdvances > 0 ? COLORS.orangeText : COLORS.green }]}>
                {pendingLeaves + pendingAdvances} Open
              </Text>
              <Text style={styles.kpiSub}>
                {pendingLeaves} leave(s) · {pendingAdvances} advance(s)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.kpiCard} onPress={() => setActiveTab("payroll")}>
              <Text style={styles.kpiLbl}>13-STEP NET PAYROLL</Text>
              <Text style={[styles.kpiVal, { color: COLORS.navy }]} numberOfLines={1}>
                {fmtHrmMoney(latestRun?.totalNet || 0, currency)}
              </Text>
              <Text style={styles.kpiSub}>
                {erpConnected ? "Dr = Cr FzpERP Connected" : "Standalone HRM Mode"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.kicker}>WORKFORCE &amp; PAYROLL PERFORMANCE INSIGHTS</Text>
            <Text style={[styles.secTitle, { marginTop: 2, marginBottom: 6 }]}>Live HR &amp; Attendance Snapshot</Text>
            <Text style={styles.rowSub}>
              {"\u2022"} Top Shift &amp; Overtime Output: {topPerformer ? `${topPerformer.employeeName} (${topPerformer.workHours}h shift + ${topPerformer.otHours}h OT)` : "All shifts on schedule"}
            </Text>
            <Text style={styles.rowSub}>
              {"\u2022"} Payroll Readiness: {latestRun ? `Run #${latestRun.id} (${latestRun.status}) · ${fmtHrmMoney(latestRun.totalNet, currency)} net across ${latestRun.employeeCount} staff` : "Ready to compute"}
            </Text>
            <Text style={styles.rowSub}>
              {"\u2022"} FzpERP Finance Bridge: {erpConnected ? "Active — Balanced Dr = Cr General Ledger vouchers enabled" : "Standalone HR & Payroll Mode"}
            </Text>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.secTitle}>1-Tap HR &amp; Payroll Actions</Text>
            <View style={styles.quickRow}>
              <TouchableOpacity style={[styles.quickBtn, { backgroundColor: COLORS.navy }]} onPress={() => setActiveTab("payroll")}>
                <Text style={styles.quickBtnTxtWhite}>13-Step Payroll &amp; Slips</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickBtn, { backgroundColor: COLORS.orange }]} onPress={() => setActiveTab("attendance")}>
                <Text style={styles.quickBtnTxtWhite}>Leaves &amp; Attendance</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickBtnOutline} onPress={() => setActiveTab("loans")}>
                <Text style={styles.quickBtnTxtNavy}>Loans, Advances &amp; EOS</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickBtnOutline} onPress={() => setActiveTab("erp")}>
                <Text style={styles.quickBtnTxtNavy}>FzpERP GL Sync (Dr=Cr)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {sub === "people" && (
        <>
          <View style={styles.headCard}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.kicker}>EMPLOYEE 360° DIRECTORY</Text>
              <Text style={styles.title} numberOfLines={1}>Active People ({employees.length})</Text>
            </View>
            {activeRole !== "Employee" && (
              <TouchableOpacity style={styles.orangeBtn} onPress={() => setShowAddEmp((v) => !v)}>
                <Text style={styles.orangeBtnTxt}>{showAddEmp ? "Close" : "+ Onboard"}</Text>
              </TouchableOpacity>
            )}
          </View>

          {showAddEmp && (
            <View style={[styles.sectionCard, { borderColor: COLORS.navyBorder, borderWidth: 2 }]}>
              <Text style={styles.secTitle}>Onboard New Employee</Text>
              <Text style={styles.lbl}>Employee Full Name</Text>
              <TextInput style={styles.input} value={newName} onChangeText={setNewName} placeholder="e.g. Omar Farooq" placeholderTextColor={COLORS.inkMuted} />
              <Text style={styles.lbl}>Department</Text>
              <TextInput style={styles.input} value={newDept} onChangeText={setNewDept} placeholder="e.g. Field Engineering" placeholderTextColor={COLORS.inkMuted} />
              <Text style={styles.lbl}>Designation &amp; Grade</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput style={[styles.input, { flex: 1 }]} value={newDesig} onChangeText={setNewDesig} placeholder="Designation" placeholderTextColor={COLORS.inkMuted} />
                <TextInput style={[styles.input, { width: 115 }]} value={newGrade} onChangeText={setNewGrade} placeholder="Grade G3" placeholderTextColor={COLORS.inkMuted} />
              </View>
              <Text style={styles.lbl}>Monthly Basic Salary ({currency})</Text>
              <TextInput style={styles.input} value={newSalary} onChangeText={setNewSalary} keyboardType="decimal-pad" placeholder="4200" placeholderTextColor={COLORS.inkMuted} />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleOnboard}>
                <Text style={styles.primaryBtnTxt}>Save Employee Profile</Text>
              </TouchableOpacity>
            </View>
          )}

          <TextInput
            style={[styles.input, { backgroundColor: COLORS.white, marginBottom: 8 }]}
            value={empSearch}
            onChangeText={setEmpSearch}
            placeholder="Search employee by name, code, role, or department..."
            placeholderTextColor={COLORS.inkMuted}
          />

          <View style={styles.filterPillsRow}>
            {departments.map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.filterPill, deptFilter === d && styles.filterPillActive]}
                onPress={() => setDeptFilter(d)}
              >
                <Text style={[styles.filterPillTxt, deptFilter === d && { color: "#FFFFFF" }]}>{d}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {filteredEmployees.map((emp) => (
            <View key={emp.id} style={styles.sectionCard}>
              <View style={styles.cardTopRow}>
                <Text style={styles.codeTxt}>{emp.employeeCode} &middot; {emp.departmentName}</Text>
                <Text style={[styles.badge, styles.badgeGreen]}>{emp.gradeName}</Text>
              </View>
              <Text style={styles.empNameTxt}>{emp.fullName}</Text>
              <Text style={styles.rowSub}>{emp.designationName}</Text>
              <View style={[styles.cardTopRow, { marginTop: 6 }]}>
                <Text style={styles.salaryTxt}>Basic {fmtHrmMoney(emp.basicSalary, currency)}/mo</Text>
                <Text style={styles.metaSmall}>Joined {emp.joiningDate}</Text>
              </View>
            </View>
          ))}
        </>
      )}

      {sub === "audit" && (
        <>
          <View style={styles.heroCard}>
            <Text style={styles.kicker}>PAGINATED USER ACTIVITY TRAIL</Text>
            <Text style={styles.title}>HR &amp; Payroll Audit Log ({filteredAudit.length})</Text>
            <Text style={styles.sub}>
              Every onboarding, shift punch, leave approval, advance, and 13-step payroll voucher sync recorded cleanly with pagination.
            </Text>
          </View>

          <View style={styles.filterPillsRow}>
            {([
              { key: "All", label: "All Actions" },
              { key: "PayrollRun", label: "Payroll" },
              { key: "Attendance", label: "Attendance" },
              { key: "LeaveRequest", label: "Leaves" },
            ] as const).map((f) => (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterPill, auditFilter === f.key && styles.filterPillActive]}
                onPress={() => {
                  setAuditFilter(f.key);
                  setAuditPage(1);
                }}
              >
                <Text style={[styles.filterPillTxt, auditFilter === f.key && { color: "#FFFFFF" }]}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {pagedAudit.length === 0 ? (
            <View style={styles.sectionCard}>
              <Text style={styles.auditSummary}>No audit entries visible for your role yet.</Text>
              <Text style={styles.metaSmall}>
                Any shift punch, leave, advance, or payroll action you perform in this session records here automatically.
              </Text>
            </View>
          ) : (
            pagedAudit.map((log) => (
              <View key={log.id} style={styles.sectionCard}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.codeTxt}>{log.entityName}</Text>
                  <Text style={[styles.badge, /Approv|Final|Sync/i.test(log.action) && styles.badgeGreen]}>{log.action}</Text>
                </View>
                <Text style={styles.auditSummary}>{log.summary}</Text>
                <Text style={styles.metaSmall}>
                  By {log.changedBy} &middot; {String(log.changedAt).replace("T", " ").slice(0, 16)}
                </Text>
              </View>
            ))
          )}

          <View style={styles.paginationBar}>
            <TouchableOpacity
              style={[styles.pageBtn, safeAuditPage <= 1 && styles.pageBtnDisabled]}
              disabled={safeAuditPage <= 1}
              onPress={() => setAuditPage((p) => Math.max(1, p - 1))}
            >
              <Text style={[styles.pageBtnTxt, safeAuditPage <= 1 && { color: COLORS.inkMuted }]}>&larr; Prev</Text>
            </TouchableOpacity>
            <Text style={styles.pageIndicator}>
              Page {safeAuditPage} of {totalAuditPages}
            </Text>
            <TouchableOpacity
              style={[styles.pageBtn, safeAuditPage >= totalAuditPages && styles.pageBtnDisabled]}
              disabled={safeAuditPage >= totalAuditPages}
              onPress={() => setAuditPage((p) => Math.min(totalAuditPages, p + 1))}
            >
              <Text style={[styles.pageBtnTxt, safeAuditPage >= totalAuditPages && { color: COLORS.inkMuted }]}>Next &rarr;</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {sub === "plans" && (
        <>
          <View style={styles.heroCard}>
            <Text style={styles.kicker}>FLAT-TIER INTERNATIONAL HRM PRICING</Text>
            <Text style={styles.title}>Enterprise HRM Plans</Text>
            <Text style={styles.sub}>
              Transparent company tiers — save 50–75% vs. per-employee payroll taxes. Run standalone or 1-click connected to FzpERP.
            </Text>
            <View style={[styles.subRow, { marginTop: 12, marginBottom: 0 }]}>
              <TouchableOpacity
                style={[styles.subBtn, annualBilling && styles.subBtnActive]}
                onPress={() => setAnnualBilling(true)}
              >
                <Text style={[styles.subTxt, annualBilling && { color: "#FFFFFF" }]}>Annual (Save 20%)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.subBtn, !annualBilling && styles.subBtnActive]}
                onPress={() => setAnnualBilling(false)}
              >
                <Text style={[styles.subTxt, !annualBilling && { color: "#FFFFFF" }]}>Monthly Billing</Text>
              </TouchableOpacity>
            </View>
          </View>

          {HRM_INTERNATIONAL_PLANS.map((plan) => {
            const price = annualBilling ? plan.annualMonthlyUsd : plan.monthlyUsd;
            return (
              <View
                key={plan.name}
                style={[styles.sectionCard, plan.featured && { borderColor: COLORS.navy, borderWidth: 2 }]}
              >
                <View style={styles.cardTopRow}>
                  <Text style={styles.planName}>{plan.name}</Text>
                  {plan.featured ? <Text style={[styles.badge, styles.badgeGreen]}>Most Popular</Text> : null}
                </View>
                <Text style={styles.planPrice}>
                  ${price}
                  <Text style={styles.planPer}> /mo {annualBilling ? "(billed yearly)" : "(month-to-month)"}</Text>
                </Text>
                <Text style={styles.metaSmall}>{plan.cap}</Text>
                <View style={{ marginTop: 8 }}>
                  {plan.features.map((f) => (
                    <Text key={f} style={styles.planBullet}>{"\u2713"} {f}</Text>
                  ))}
                </View>
                <TouchableOpacity
                  style={[styles.primaryBtn, plan.featured && { backgroundColor: COLORS.orange }]}
                  onPress={() =>
                    Linking.openURL(`mailto:support@fieldzenpro.com?subject=${encodeURIComponent(`Enterprise HRM ${plan.name} Plan`)}`).catch(() => {
                      Alert.alert("Plan Activation", `Contact support@fieldzenpro.com to activate ${plan.name} ($${price}/mo).`);
                    })
                  }
                >
                  <Text style={styles.primaryBtnTxt}>Activate {plan.name} &rarr;</Text>
                </TouchableOpacity>
              </View>
            );
          })}

          <TouchableOpacity
            style={styles.bundleCard}
            onPress={() => Linking.openURL(`${ERP_PORTAL_URL}/landing`).catch(() => {})}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.bundleKicker}>CONNECTED SUITE BUNDLE (FZPERP + ENTERPRISE HRM)</Text>
              <Text style={styles.bundleTitle}>
                Full Commercial ERP + Multi-Entity HRM — {annualBilling ? "$649/mo (Annual)" : "$799/mo"}
              </Text>
              <Text style={styles.bundleSub}>
                Includes BOQ &amp; Supply Quotations, Multi-Warehouse Stock, ARF/Cheque Treasury, and 13-Step Payroll with 1-click GL sync.
              </Text>
            </View>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 12, paddingBottom: 30, width: "100%", maxWidth: 760, alignSelf: "center" },
  subRow: { flexDirection: "row", backgroundColor: COLORS.slate100, borderRadius: 999, padding: 3, borderWidth: 1, borderColor: COLORS.border, marginBottom: 12 },
  subBtn: { flex: 1, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  subBtnActive: { backgroundColor: COLORS.navy },
  subTxt: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
  roleBar: { backgroundColor: COLORS.white, borderRadius: 14, padding: 10, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  roleBarLbl: { fontSize: 11.5, fontWeight: "800", color: COLORS.inkMuted, marginBottom: 6 },
  rolePill: { paddingHorizontal: 12, height: 34, borderRadius: 999, backgroundColor: COLORS.slate50, borderWidth: 1, borderColor: COLORS.border, alignItems: "center", justifyContent: "center" },
  rolePillActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  rolePillTxt: { fontSize: 12, fontWeight: "800", color: COLORS.ink },
  punchCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.navyBorder, marginBottom: 12 },
  punchCardActive: { backgroundColor: COLORS.greenSoft, borderColor: COLORS.greenBorder },
  punchTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink, marginTop: 2 },
  punchSub: { fontSize: 12.5, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 2 },
  punchBtn: { backgroundColor: COLORS.green, paddingHorizontal: 15, height: 46, borderRadius: 999, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  punchBtnTxt: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  heroCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 12 },
  headCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  kicker: { fontSize: 10.5, fontWeight: "900", color: COLORS.orangeText, letterSpacing: 0.6 },
  title: { fontSize: 21, fontWeight: "800", color: COLORS.ink, marginTop: 2 },
  sub: { fontSize: 13.5, color: COLORS.inkSecondary, lineHeight: 19, marginTop: 4 },
  orangeBtn: { backgroundColor: COLORS.orange, paddingHorizontal: 14, height: 42, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  orangeBtnTxt: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "800" },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 },
  kpiCard: { flexBasis: "47%", flexGrow: 1, backgroundColor: COLORS.white, borderRadius: 15, padding: 13, borderWidth: 1.5, borderColor: COLORS.border },
  kpiLbl: { fontSize: 10.5, fontWeight: "800", color: COLORS.inkMuted, letterSpacing: 0.4 },
  kpiVal: { fontSize: 20, fontWeight: "900", marginTop: 4 },
  kpiSub: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted, marginTop: 2 },
  sectionCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  secTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink, marginBottom: 10 },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickBtn: { flexBasis: "47%", flexGrow: 1, minHeight: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  quickBtnOutline: { flexBasis: "47%", flexGrow: 1, minHeight: 48, borderRadius: 12, backgroundColor: COLORS.navySoft, borderWidth: 1.5, borderColor: COLORS.navyBorder, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  quickBtnTxtWhite: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "800" },
  quickBtnTxtNavy: { color: COLORS.navy, fontSize: 13.5, fontWeight: "800" },
  filterPillsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  filterPill: { paddingHorizontal: 13, minHeight: 38, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.border, alignItems: "center", justifyContent: "center" },
  filterPillActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  filterPillTxt: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
  cardTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  codeTxt: { flex: 1, fontSize: 13, fontWeight: "800", color: COLORS.navy },
  empNameTxt: { fontSize: 17, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  rowSub: { fontSize: 13, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 2 },
  salaryTxt: { fontSize: 15, fontWeight: "900", color: COLORS.ink },
  auditSummary: { fontSize: 14.5, fontWeight: "800", color: COLORS.ink, marginTop: 5, lineHeight: 20 },
  metaSmall: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted, marginTop: 3 },
  badge: { fontSize: 11, fontWeight: "800", color: COLORS.navy, backgroundColor: COLORS.navySoft, borderWidth: 1, borderColor: COLORS.navyBorder, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: "hidden" },
  badgeGreen: { color: COLORS.green, backgroundColor: COLORS.greenSoft, borderColor: COLORS.greenBorder },
  paginationBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: COLORS.white, borderRadius: 14, padding: 10, borderWidth: 1.5, borderColor: COLORS.border, marginTop: 4 },
  pageBtn: { paddingHorizontal: 14, height: 40, borderRadius: 999, backgroundColor: COLORS.navySoft, borderWidth: 1, borderColor: COLORS.navyBorder, alignItems: "center", justifyContent: "center" },
  pageBtnDisabled: { backgroundColor: COLORS.slate100, borderColor: COLORS.border },
  pageBtnTxt: { fontSize: 13, fontWeight: "800", color: COLORS.navy },
  pageIndicator: { fontSize: 13, fontWeight: "800", color: COLORS.ink },
  lbl: { fontSize: 12, fontWeight: "800", color: COLORS.inkMuted, marginTop: 8, marginBottom: 5 },
  input: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11, fontSize: 14.5, color: COLORS.ink, backgroundColor: COLORS.slate50 },
  primaryBtn: { backgroundColor: COLORS.navy, minHeight: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 12 },
  primaryBtnTxt: { color: "#FFFFFF", fontSize: 14.5, fontWeight: "800" },
  planName: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  planPrice: { fontSize: 28, fontWeight: "900", color: COLORS.navy, marginTop: 4 },
  planPer: { fontSize: 13, fontWeight: "700", color: COLORS.inkMuted },
  planBullet: { fontSize: 13.5, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 4, lineHeight: 19 },
  bundleCard: { backgroundColor: COLORS.greenSoft, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.greenBorder, marginTop: 2 },
  bundleKicker: { fontSize: 10, fontWeight: "900", color: COLORS.green, letterSpacing: 0.5 },
  bundleTitle: { fontSize: 15.5, fontWeight: "800", color: COLORS.ink, marginTop: 3 },
  bundleSub: { fontSize: 12.5, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 3, lineHeight: 18 },
});
