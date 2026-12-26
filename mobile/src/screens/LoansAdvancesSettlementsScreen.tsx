import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from "react-native";
import { COLORS } from "../theme/colors";
import { useHrmMobile } from "../context/HrmMobileContext";
import { fmtHrmMoney } from "../api/hrmMobileApi";

export const LoansAdvancesSettlementsScreen: React.FC = () => {
  const {
    activeRole,
    currency,
    employees,
    advances,
    loans,
    settlements,
    requestSalaryAdvance,
    approveSalaryAdvance,
    issueEmployeeLoan,
    recordLoanInstallment,
    finalizeSettlement,
  } = useHrmMobile();

  const [sub, setSub] = useState<"advances" | "loans" | "eos">("advances");

  // Advance form
  const [showAdvForm, setShowAdvForm] = useState(false);
  const [advEmpId, setAdvEmpId] = useState<number>(employees[0]?.id || 101);
  const [advAmt, setAdvAmt] = useState("450");
  const [advReason, setAdvReason] = useState("");

  // Loan form
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [loanEmpId, setLoanEmpId] = useState<number>(employees[0]?.id || 101);
  const [loanAmt, setLoanAmt] = useState("2400");
  const [loanInst, setLoanInst] = useState("12");

  const canApprove = activeRole !== "Employee";

  const handleRequestAdv = async () => {
    const amt = parseFloat(advAmt);
    if (!(amt > 0)) {
      Alert.alert("Amount Required", "Enter a valid advance amount.");
      return;
    }
    await requestSalaryAdvance({
      employeeId: advEmpId,
      amount: amt,
      reason: advReason || "Salary advance",
    });
    setAdvReason("");
    setShowAdvForm(false);
  };

  const handleIssueLoan = async () => {
    const amt = parseFloat(loanAmt);
    const inst = parseInt(loanInst, 10) || 12;
    if (!(amt > 0)) {
      Alert.alert("Amount Required", "Enter a valid loan amount.");
      return;
    }
    await issueEmployeeLoan({
      employeeId: loanEmpId,
      loanAmount: amt,
      totalInstallments: inst,
    });
    setShowLoanForm(false);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.subRow}>
        <TouchableOpacity style={[styles.subBtn, sub === "advances" && styles.subBtnActive]} onPress={() => setSub("advances")}>
          <Text style={[styles.subTxt, sub === "advances" && { color: "#FFFFFF" }]}>Advances ({advances.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.subBtn, sub === "loans" && styles.subBtnActive]} onPress={() => setSub("loans")}>
          <Text style={[styles.subTxt, sub === "loans" && { color: "#FFFFFF" }]}>Loans ({loans.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.subBtn, sub === "eos" && styles.subBtnActive]} onPress={() => setSub("eos")}>
          <Text style={[styles.subTxt, sub === "eos" && { color: "#FFFFFF" }]}>Final EOS ({settlements.length})</Text>
        </TouchableOpacity>
      </View>

      {sub === "advances" && (
        <>
          <View style={styles.headCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>SALARY ADVANCES &amp; AUTO-RECOVERY</Text>
              <Text style={styles.title}>Salary Advances</Text>
            </View>
            <TouchableOpacity style={styles.orangeBtn} onPress={() => setShowAdvForm((v) => !v)}>
              <Text style={styles.orangeBtnTxt}>{showAdvForm ? "Close" : "+ Advance"}</Text>
            </TouchableOpacity>
          </View>

          {showAdvForm && (
            <View style={[styles.card, { borderColor: COLORS.navyBorder, borderWidth: 2 }]}>
              <Text style={styles.formTitle}>Request Salary Advance</Text>
              <Text style={styles.lbl}>Select Employee</Text>
              <View style={styles.chipRow}>
                {employees.map((e) => {
                  const sel = e.id === advEmpId;
                  return (
                    <TouchableOpacity key={e.id} style={[styles.chip, sel && styles.chipActive]} onPress={() => setAdvEmpId(e.id)}>
                      <Text style={[styles.chipTxt, sel && { color: "#FFFFFF" }]}>{e.fullName}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.lbl}>Advance Amount ({currency})</Text>
              <TextInput style={styles.input} value={advAmt} onChangeText={setAdvAmt} keyboardType="decimal-pad" placeholder="450" placeholderTextColor={COLORS.inkMuted} />
              <Text style={styles.lbl}>Reason</Text>
              <TextInput style={styles.input} value={advReason} onChangeText={setAdvReason} placeholder="e.g. Site travel or family emergency" placeholderTextColor={COLORS.inkMuted} />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleRequestAdv}>
                <Text style={styles.primaryTxt}>Submit Advance Request</Text>
              </TouchableOpacity>
            </View>
          )}

          {advances.map((adv) => {
            const approved = adv.status !== "Pending";
            return (
              <View key={adv.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.code}>{adv.employeeCode} &middot; Recovers {adv.recoveryMonth}</Text>
                  <Text style={[styles.badge, approved ? styles.badgeGreen : styles.badgeOrange]}>
                    {adv.erpVoucherNumber ? `Synced · ${adv.erpVoucherNumber}` : adv.status}
                  </Text>
                </View>
                <Text style={styles.empTxt}>{adv.employeeName}</Text>
                <Text style={styles.metaTxt}>{adv.reason}</Text>
                <Text style={styles.amtTxt}>{fmtHrmMoney(adv.amount, currency)}</Text>

                {!approved && canApprove && (
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={async () => {
                      await approveSalaryAdvance(adv.id);
                      Alert.alert("Advance Approved", `Approved ${fmtHrmMoney(adv.amount, currency)} advance for ${adv.employeeName}.`);
                    }}
                  >
                    <Text style={styles.approveTxt}>Approve &amp; Queue Disbursement</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </>
      )}

      {sub === "loans" && (
        <>
          <View style={styles.headCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>INSTALLMENT LOANS &amp; PAYROLL DEDUCTION</Text>
              <Text style={styles.title}>Employee Loans</Text>
            </View>
            {canApprove && (
              <TouchableOpacity style={styles.orangeBtn} onPress={() => setShowLoanForm((v) => !v)}>
                <Text style={styles.orangeBtnTxt}>{showLoanForm ? "Close" : "+ Issue Loan"}</Text>
              </TouchableOpacity>
            )}
          </View>

          {showLoanForm && (
            <View style={[styles.card, { borderColor: COLORS.navyBorder, borderWidth: 2 }]}>
              <Text style={styles.formTitle}>Issue Multi-Installment Employee Loan</Text>
              <Text style={styles.lbl}>Select Employee</Text>
              <View style={styles.chipRow}>
                {employees.map((e) => {
                  const sel = e.id === loanEmpId;
                  return (
                    <TouchableOpacity key={e.id} style={[styles.chip, sel && styles.chipActive]} onPress={() => setLoanEmpId(e.id)}>
                      <Text style={[styles.chipTxt, sel && { color: "#FFFFFF" }]}>{e.fullName}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Principal ({currency})</Text>
                  <TextInput style={styles.input} value={loanAmt} onChangeText={setLoanAmt} keyboardType="decimal-pad" placeholder="2400" placeholderTextColor={COLORS.inkMuted} />
                </View>
                <View style={{ width: 120 }}>
                  <Text style={styles.lbl}>Months</Text>
                  <TextInput style={styles.input} value={loanInst} onChangeText={setLoanInst} keyboardType="number-pad" placeholder="12" placeholderTextColor={COLORS.inkMuted} />
                </View>
              </View>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleIssueLoan}>
                <Text style={styles.primaryTxt}>Issue Employee Loan</Text>
              </TouchableOpacity>
            </View>
          )}

          {loans.map((ln) => {
            const closed = ln.status === "Closed" || ln.remainingBalance <= 0;
            return (
              <View key={ln.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.code}>{ln.employeeCode} &middot; {ln.departmentName}</Text>
                  <Text style={[styles.badge, closed ? styles.badgeGreen : styles.badgeOrange]}>
                    {closed ? "Paid Off" : `${ln.remainingInstallments}/${ln.totalInstallments} left`}
                  </Text>
                </View>
                <Text style={styles.empTxt}>{ln.employeeName}</Text>
                <Text style={styles.amtTxt}>
                  {fmtHrmMoney(ln.remainingBalance, currency)} <Text style={styles.remSub}>remaining of {fmtHrmMoney(ln.loanAmount, currency)}</Text>
                </Text>
                <Text style={styles.metaTxt}>
                  Monthly deduction: {fmtHrmMoney(ln.installmentAmount, currency)}/mo{ln.erpVoucherNumber ? ` · ${ln.erpVoucherNumber}` : ""}
                </Text>
                {!closed && canApprove && (
                  <TouchableOpacity
                    style={[styles.approveBtn, { backgroundColor: COLORS.navy }]}
                    onPress={() => recordLoanInstallment(ln.id)}
                  >
                    <Text style={styles.approveTxt}>Record {fmtHrmMoney(ln.installmentAmount, currency)} Installment</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </>
      )}

      {sub === "eos" && (
        <>
          <View style={styles.headCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>END-OF-SERVICE GRATUITY &amp; LEAVE ENCASHMENT</Text>
              <Text style={styles.title}>Final Settlements</Text>
            </View>
          </View>

          {settlements.map((st) => (
            <View key={st.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.code}>{st.employeeCode} &middot; {st.separationType} ({st.yearsOfService} yrs)</Text>
                <Text style={[styles.badge, st.isFinal ? styles.badgeGreen : styles.badgeOrange]}>
                  {st.isFinal ? (st.erpVoucherNumber ? `Final · ${st.erpVoucherNumber}` : "Finalized") : "Draft Calculation"}
                </Text>
              </View>
              <Text style={styles.empTxt}>{st.employeeName}</Text>
              <Text style={styles.metaTxt}>
                Gratuity {fmtHrmMoney(st.gratuityAmount, currency)} + Leave Encash {fmtHrmMoney(st.leaveEncashmentAmount, currency)} + Salary {fmtHrmMoney(st.pendingSalary, currency)}
                {st.recoveriesDeduction > 0 ? ` − Recoveries ${fmtHrmMoney(st.recoveriesDeduction, currency)}` : ""}
              </Text>
              <Text style={styles.amtTxt}>{fmtHrmMoney(st.netSettlement, currency)} <Text style={styles.remSub}>net EOS payout</Text></Text>

              {!st.isFinal && canApprove && (
                <TouchableOpacity
                  style={styles.approveBtn}
                  onPress={async () => {
                    await finalizeSettlement(st.id);
                    Alert.alert("EOS Settlement Finalized", `Finalized ${st.employeeName}'s settlement and queued ERP voucher.`);
                  }}
                >
                  <Text style={styles.approveTxt}>Finalize EOS &amp; Post Voucher</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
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
  subTxt: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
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
  empTxt: { fontSize: 17, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  metaTxt: { fontSize: 12.5, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 3, lineHeight: 18 },
  amtTxt: { fontSize: 21, fontWeight: "900", color: COLORS.ink, marginTop: 6 },
  remSub: { fontSize: 13, fontWeight: "700", color: COLORS.inkMuted },
  approveBtn: { marginTop: 10, minHeight: 46, borderRadius: 12, backgroundColor: COLORS.green, alignItems: "center", justifyContent: "center" },
  approveTxt: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  formTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink, marginBottom: 6 },
  lbl: { fontSize: 12, fontWeight: "800", color: COLORS.inkMuted, marginTop: 8, marginBottom: 5 },
  input: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11, fontSize: 15, color: COLORS.ink, backgroundColor: COLORS.slate50 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, minHeight: 38, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.slate50, alignItems: "center", justifyContent: "center" },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipTxt: { fontSize: 12.5, fontWeight: "800", color: COLORS.ink },
  primaryBtn: { backgroundColor: COLORS.navy, minHeight: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 14 },
  primaryTxt: { color: "#FFFFFF", fontSize: 14.5, fontWeight: "800" },
});
