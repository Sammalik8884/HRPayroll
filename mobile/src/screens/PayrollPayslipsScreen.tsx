import React, { useState, useMemo } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Share, Alert } from "react-native";
import { COLORS } from "../theme/colors";
import { useHrmMobile } from "../context/HrmMobileContext";
import { compute13StepPayslip, fmtHrmMoney, MONTH_NAMES } from "../api/hrmMobileApi";

export const PayrollPayslipsScreen: React.FC = () => {
  const {
    activeRole,
    companyName,
    currency,
    employees,
    payrollRuns,
    erpConnected,
    createMonthlyPayrollRun,
    finalizePayrollRun,
  } = useHrmMobile();

  const [sub, setSub] = useState<"runs" | "payslip">(activeRole === "Employee" ? "payslip" : "runs");
  const [selectedEmpId, setSelectedEmpId] = useState<number>(employees[0]?.id || 101);
  const [whatIfBasic, setWhatIfBasic] = useState("");

  const activeEmp = useMemo(
    () => employees.find((e) => e.id === selectedEmpId) || employees[0],
    [employees, selectedEmpId]
  );

  const slip = useMemo(() => {
    if (!activeEmp) return null;
    const override = parseFloat(whatIfBasic);
    return compute13StepPayslip(activeEmp, override > 0 ? override : undefined);
  }, [activeEmp, whatIfBasic]);

  const canRunPayroll = activeRole === "HR Manager" || activeRole === "Payroll Officer";

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.subRow}>
        <TouchableOpacity style={[styles.subBtn, sub === "runs" && styles.subBtnActive]} onPress={() => setSub("runs")}>
          <Text style={[styles.subTxt, sub === "runs" && { color: "#FFFFFF" }]}>13-Step Runs ({payrollRuns.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.subBtn, sub === "payslip" && styles.subBtnActive]} onPress={() => setSub("payslip")}>
          <Text style={[styles.subTxt, sub === "payslip" && { color: "#FFFFFF" }]}>Payslip &amp; What-If</Text>
        </TouchableOpacity>
      </View>

      {sub === "runs" && (
        <>
          <View style={styles.headCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>13-STEP STATUTORY PAYROLL ENGINE</Text>
              <Text style={styles.title}>Monthly Payroll Cycles</Text>
            </View>
            {canRunPayroll && (
              <TouchableOpacity
                style={styles.orangeBtn}
                onPress={async () => {
                  const run = await createMonthlyPayrollRun();
                  Alert.alert(
                    "13-Step Payroll Computed",
                    `Provisional payroll run #${run.id} calculated for ${run.employeeCount} staff (${fmtHrmMoney(run.totalNet, currency)} net).`
                  );
                }}
              >
                <Text style={styles.orangeBtnTxt}>+ Run Cycle</Text>
              </TouchableOpacity>
            )}
          </View>

          {payrollRuns.map((run) => {
            const finalized = run.status === "Final";
            const monthLbl = `${MONTH_NAMES[(run.month - 1 + 12) % 12]} ${run.year}`;
            return (
              <View key={run.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.code}>RUN #{run.id} &middot; {monthLbl}</Text>
                  <Text style={[styles.badge, finalized ? styles.badgeGreen : styles.badgeOrange]}>
                    {finalized
                      ? run.erpVoucherNumber
                        ? `Synced · ${run.erpVoucherNumber}`
                        : "Finalized"
                      : "Provisional"}
                  </Text>
                </View>

                <Text style={styles.netBig}>{fmtHrmMoney(run.totalNet, currency)} <Text style={styles.netSub}>net disbursement</Text></Text>
                <Text style={styles.metaTxt}>
                  {run.employeeCount} staff &middot; Gross {fmtHrmMoney(run.totalGross, currency)} &middot; Statutory {fmtHrmMoney(run.statutoryTotal, currency)} &middot; Recoveries {fmtHrmMoney(run.recoveriesTotal, currency)}
                </Text>

                <View style={styles.btnRow}>
                  {!finalized && canRunPayroll && (
                    <TouchableOpacity
                      style={[styles.actBtn, { backgroundColor: COLORS.green, borderColor: COLORS.green }]}
                      onPress={async () => {
                        const msg = await finalizePayrollRun(run.id);
                        Alert.alert("Payroll Finalized", msg);
                      }}
                    >
                      <Text style={[styles.actTxt, { color: "#FFFFFF" }]}>
                        {erpConnected ? "Finalize & Post GL Voucher" : "Finalize Payroll Run"}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.actBtn}
                    onPress={() =>
                      Share.share({
                        message: `${companyName} — Payroll Batch ${monthLbl} (Run #${run.id})\nHeadcount: ${run.employeeCount}\nGross: ${fmtHrmMoney(run.totalGross, currency)}\nNet Bank Disbursement: ${fmtHrmMoney(run.totalNet, currency)}${run.erpVoucherNumber ? `\nERP Journal Voucher: ${run.erpVoucherNumber} (Dr = Cr)` : ""}`,
                      }).catch(() => {})
                    }
                  >
                    <Text style={styles.actTxt}>Share Bank Batch</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </>
      )}

      {sub === "payslip" && slip && (
        <>
          <View style={styles.card}>
            <Text style={styles.kicker}>3-LAYER OVERRIDES &amp; WHAT-IF SIMULATOR</Text>
            <Text style={styles.formTitle}>Select Employee &amp; Simulate Salary</Text>
            <View style={styles.chipRow}>
              {employees.map((e) => {
                const sel = e.id === activeEmp?.id;
                return (
                  <TouchableOpacity
                    key={e.id}
                    style={[styles.chip, sel && styles.chipActive]}
                    onPress={() => {
                      setSelectedEmpId(e.id);
                      setWhatIfBasic("");
                    }}
                  >
                    <Text style={[styles.chipTxt, sel && { color: "#FFFFFF" }]}>{e.fullName}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.lbl}>Optional What-If Basic Salary Override ({currency})</Text>
            <TextInput
              style={styles.input}
              value={whatIfBasic}
              onChangeText={setWhatIfBasic}
              keyboardType="decimal-pad"
              placeholder={`Current basic: ${activeEmp?.basicSalary || 4500}`}
              placeholderTextColor={COLORS.inkMuted}
            />
          </View>

          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.code}>{slip.employeeCode} &middot; {slip.gradeName}</Text>
              <Text style={[styles.badge, styles.badgeGreen]}>{slip.presentDays}d Present · +{slip.overtimeHours}h OT</Text>
            </View>
            <Text style={styles.slipEmp}>{slip.employeeName}</Text>
            <Text style={styles.metaTxt}>{slip.designationName} &middot; {slip.departmentName}</Text>

            <View style={styles.divider} />
            <Text style={styles.groupHdr}>EARNINGS &amp; OVERTIME</Text>
            <View style={styles.lineRow}><Text style={styles.lineLbl}>Basic Monthly Salary</Text><Text style={styles.lineVal}>{fmtHrmMoney(slip.basicSalary, currency)}</Text></View>
            <View style={styles.lineRow}><Text style={styles.lineLbl}>Grade Housing Allowance (20%)</Text><Text style={styles.lineVal}>{fmtHrmMoney(slip.housingAllowance, currency)}</Text></View>
            <View style={styles.lineRow}><Text style={styles.lineLbl}>Field &amp; Mobility Allowance (10%)</Text><Text style={styles.lineVal}>{fmtHrmMoney(slip.fieldAllowance, currency)}</Text></View>
            <View style={styles.lineRow}><Text style={styles.lineLbl}>Payable Overtime (1.5x · {slip.overtimeHours}h)</Text><Text style={styles.lineVal}>{fmtHrmMoney(slip.overtimePay, currency)}</Text></View>
            <View style={[styles.lineRow, styles.boldRow]}><Text style={styles.boldLbl}>Gross Earnings</Text><Text style={styles.boldVal}>{fmtHrmMoney(slip.grossSalary, currency)}</Text></View>

            <View style={styles.divider} />
            <Text style={styles.groupHdr}>STATUTORY &amp; LOAN/ADVANCE RECOVERIES</Text>
            <View style={styles.lineRow}><Text style={styles.lineLbl}>Statutory Tax &amp; Provident Share</Text><Text style={[styles.lineVal, { color: COLORS.danger }]}>-{fmtHrmMoney(slip.statutoryTaxAndFund, currency)}</Text></View>
            {slip.advanceRecovery > 0 && (
              <View style={styles.lineRow}><Text style={styles.lineLbl}>Salary Advance Auto-Recovery</Text><Text style={[styles.lineVal, { color: COLORS.danger }]}>-{fmtHrmMoney(slip.advanceRecovery, currency)}</Text></View>
            )}
            {slip.loanInstallment > 0 && (
              <View style={styles.lineRow}><Text style={styles.lineLbl}>Employee Loan Installment</Text><Text style={[styles.lineVal, { color: COLORS.danger }]}>-{fmtHrmMoney(slip.loanInstallment, currency)}</Text></View>
            )}

            <View style={styles.netBanner}>
              <View>
                <Text style={styles.netBannerLbl}>NET TAKE-HOME PAY</Text>
                <Text style={styles.netBannerSub}>+ {fmtHrmMoney(slip.employerContribution, currency)} Employer Statutory Share</Text>
              </View>
              <Text style={styles.netBannerVal}>{fmtHrmMoney(slip.netSalary, currency)}</Text>
            </View>

            <TouchableOpacity
              style={[styles.actBtn, { marginTop: 12, backgroundColor: COLORS.navy, borderColor: COLORS.navy }]}
              onPress={() =>
                Share.share({
                  message: `${companyName} — 13-Step Payslip (${slip.employeeName} · ${slip.employeeCode})\nGross: ${fmtHrmMoney(slip.grossSalary, currency)}\nStatutory & Recoveries: -${fmtHrmMoney(slip.grossSalary - slip.netSalary, currency)}\nNet Take-Home Pay: ${fmtHrmMoney(slip.netSalary, currency)}`,
                }).catch(() => {})
              }
            >
              <Text style={[styles.actTxt, { color: "#FFFFFF" }]}>Share Itemized Payslip</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 12, paddingBottom: 30, width: "100%", maxWidth: 760, alignSelf: "center" },
  subRow: { flexDirection: "row", backgroundColor: COLORS.slate100, borderRadius: 999, padding: 3, borderWidth: 1, borderColor: COLORS.border, marginBottom: 12 },
  subBtn: { flex: 1, height: 42, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  subBtnActive: { backgroundColor: COLORS.navy },
  subTxt: { fontSize: 13, fontWeight: "800", color: COLORS.ink },
  headCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  kicker: { fontSize: 10, fontWeight: "900", color: COLORS.orangeText, letterSpacing: 0.6 },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.ink },
  orangeBtn: { backgroundColor: COLORS.orange, paddingHorizontal: 14, height: 42, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  orangeBtnTxt: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "800" },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  code: { flex: 1, fontSize: 13, fontWeight: "800", color: COLORS.navy },
  badge: { fontSize: 11, fontWeight: "800", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, borderWidth: 1, overflow: "hidden" },
  badgeGreen: { color: COLORS.green, backgroundColor: COLORS.greenSoft, borderColor: COLORS.greenBorder },
  badgeOrange: { color: COLORS.orangeText, backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orangeBorder },
  netBig: { fontSize: 22, fontWeight: "900", color: COLORS.ink, marginTop: 6 },
  netSub: { fontSize: 13, fontWeight: "700", color: COLORS.inkMuted },
  metaTxt: { fontSize: 12.5, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 3, lineHeight: 18 },
  btnRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  actBtn: { flexGrow: 1, minHeight: 46, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center" },
  actTxt: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  formTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink, marginTop: 2, marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, minHeight: 38, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.slate50, alignItems: "center", justifyContent: "center" },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipTxt: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
  lbl: { fontSize: 12, fontWeight: "800", color: COLORS.inkMuted, marginTop: 10, marginBottom: 5 },
  input: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11, fontSize: 15, color: COLORS.ink, backgroundColor: COLORS.slate50 },
  slipEmp: { fontSize: 19, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  divider: { height: 1, backgroundColor: COLORS.borderSubtle, marginVertical: 10 },
  groupHdr: { fontSize: 10.5, fontWeight: "900", color: COLORS.inkMuted, letterSpacing: 0.5, marginBottom: 4 },
  lineRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  lineLbl: { fontSize: 13.5, fontWeight: "600", color: COLORS.inkSecondary },
  lineVal: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  boldRow: { borderTopWidth: 1, borderColor: COLORS.borderSubtle, marginTop: 4, paddingTop: 6 },
  boldLbl: { fontSize: 14.5, fontWeight: "800", color: COLORS.ink },
  boldVal: { fontSize: 15.5, fontWeight: "900", color: COLORS.navy },
  netBanner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: COLORS.greenSoft, borderRadius: 14, padding: 13, borderWidth: 1.5, borderColor: COLORS.greenBorder, marginTop: 12 },
  netBannerLbl: { fontSize: 11, fontWeight: "900", color: COLORS.green, letterSpacing: 0.5 },
  netBannerSub: { fontSize: 11.5, fontWeight: "700", color: COLORS.inkSecondary, marginTop: 2 },
  netBannerVal: { fontSize: 22, fontWeight: "900", color: COLORS.green },
});
