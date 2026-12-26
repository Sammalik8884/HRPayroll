import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Linking, Alert } from "react-native";
import { COLORS } from "../theme/colors";
import { useHrmMobile } from "../context/HrmMobileContext";
import { fmtHrmMoney, ERP_PORTAL_URL } from "../api/hrmMobileApi";

export const ErpFinanceBridgeScreen: React.FC = () => {
  const {
    currency,
    erpConnected,
    payrollRuns,
    syncEvents,
    toggleErpConnectionMode,
    pushPendingErpVouchers,
  } = useHrmMobile();

  const latestRun = payrollRuns[0];
  const gross = latestRun?.totalGross || 35640;
  const employerShare = Math.round(gross * 0.065);
  const totalDebit = gross + employerShare;
  const statutoryCr = (latestRun?.statutoryTotal || 3860) + employerShare;
  const recoveriesCr = latestRun?.recoveriesTotal || 800;
  const netCr = totalDebit - statutoryCr - recoveriesCr;

  const pendingCount =
    syncEvents.filter((e) => e.syncStatus !== "Synced").length +
    payrollRuns.filter((r) => r.status === "Final" && r.erpSyncStatus !== "Synced").length;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.modeCard, erpConnected ? styles.modeConnected : styles.modeStandalone]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: erpConnected ? COLORS.green : COLORS.navy }]}>
            {erpConnected ? "1-CLICK FZPERP FINANCE BRIDGE ACTIVE" : "STANDALONE ENTERPRISE HRM MODE"}
          </Text>
          <Text style={styles.title}>
            {erpConnected ? "Connected Double-Entry GL Posting" : "Standalone HR & Payroll Ledger"}
          </Text>
          <Text style={styles.sub}>
            {erpConnected
              ? "Finalized payroll runs, salary advances, loans, and EOS settlements automatically post balanced Dr = Cr journal vouchers to FzpERP."
              : "Operating independently with zero external server dependency. Enable the bridge anytime to push vouchers to FzpERP."}
          </Text>
        </View>
        <TouchableOpacity style={styles.toggleBtn} onPress={toggleErpConnectionMode}>
          <Text style={styles.toggleBtnTxt}>{erpConnected ? "Switch Standalone" : "Connect FzpERP"}</Text>
        </TouchableOpacity>
      </View>

      {/* Balanced Double-Entry Journal Voucher Preview */}
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.code}>BALANCED DOUBLE-ENTRY VOUCHER PREVIEW</Text>
          <Text style={styles.drCrBadge}>Dr = Cr {"\u2713"} {fmtHrmMoney(totalDebit, currency)}</Text>
        </View>

        <View style={styles.jvRow}>
          <Text style={styles.jvAcct}>5120 · Wages, Salaries &amp; Overtime Expense</Text>
          <Text style={styles.jvDr}>Dr {fmtHrmMoney(gross, currency)}</Text>
        </View>
        <View style={styles.jvRow}>
          <Text style={styles.jvAcct}>5140 · Employer Statutory Contributions</Text>
          <Text style={styles.jvDr}>Dr {fmtHrmMoney(employerShare, currency)}</Text>
        </View>
        <View style={styles.jvRow}>
          <Text style={styles.jvAcct}>2110 · Net Payroll Payable (Bank Batch)</Text>
          <Text style={styles.jvCr}>Cr {fmtHrmMoney(netCr, currency)}</Text>
        </View>
        <View style={styles.jvRow}>
          <Text style={styles.jvAcct}>2210 · Statutory Tax &amp; Fund Withholdings</Text>
          <Text style={styles.jvCr}>Cr {fmtHrmMoney(statutoryCr, currency)}</Text>
        </View>
        <View style={styles.jvRow}>
          <Text style={styles.jvAcct}>1320 · Employee Advances &amp; Loans Recovered</Text>
          <Text style={styles.jvCr}>Cr {fmtHrmMoney(recoveriesCr, currency)}</Text>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.pushBtn, !erpConnected && { opacity: 0.55 }]}
            disabled={!erpConnected}
            onPress={async () => {
              const cnt = await pushPendingErpVouchers();
              Alert.alert(
                "FzpERP Ledger Sync",
                cnt > 0
                  ? `Pushed ${cnt} pending finance voucher(s) to FzpERP General Ledger (Dr = Cr reconciled).`
                  : "All finalized payroll and advance vouchers are already synced with FzpERP."
              );
            }}
          >
            <Text style={styles.pushTxt}>
              Push Pending Vouchers to FzpERP{pendingCount > 0 ? ` (${pendingCount})` : ""}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.erpLinkBtn}
            onPress={() => Linking.openURL(`${ERP_PORTAL_URL}/landing`).catch(() => {})}
          >
            <Text style={styles.erpLinkTxt}>Open FzpERP Portal &rarr;</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.secHeader}>Recent Finance Sync Vouchers ({syncEvents.length})</Text>
      {syncEvents.map((ev) => {
        const synced = ev.syncStatus === "Synced";
        return (
          <View key={ev.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.code}>{ev.referenceCode} &middot; {ev.eventType.replace(/_/g, " ")}</Text>
              <Text style={[styles.badge, synced ? styles.badgeGreen : styles.badgeOrange]}>
                {ev.externalVoucherNumber || ev.syncStatus}
              </Text>
            </View>
            <Text style={styles.amtTxt}>{fmtHrmMoney(ev.netDisbursementAmount, currency)} <Text style={styles.remSub}>net posted</Text></Text>
            <Text style={styles.metaTxt}>
              Gross {fmtHrmMoney(ev.grossAmount, currency)} &middot; Statutory {fmtHrmMoney(ev.statutoryLiabilitiesAmount, currency)} &middot; Recoveries {fmtHrmMoney(ev.recoveriesAmount, currency)}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 12, paddingBottom: 30, width: "100%", maxWidth: 760, alignSelf: "center" },
  modeCard: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, padding: 15, borderWidth: 1.5, marginBottom: 12 },
  modeConnected: { backgroundColor: COLORS.greenSoft, borderColor: COLORS.greenBorder },
  modeStandalone: { backgroundColor: COLORS.white, borderColor: COLORS.border },
  kicker: { fontSize: 10, fontWeight: "900", letterSpacing: 0.6 },
  title: { fontSize: 19, fontWeight: "800", color: COLORS.ink, marginTop: 2 },
  sub: { fontSize: 13, color: COLORS.inkSecondary, lineHeight: 18, marginTop: 3 },
  toggleBtn: { backgroundColor: COLORS.navy, paddingHorizontal: 13, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  toggleBtnTxt: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 },
  code: { flex: 1, fontSize: 12, fontWeight: "900", color: COLORS.navy, letterSpacing: 0.3 },
  drCrBadge: { fontSize: 11.5, fontWeight: "900", color: COLORS.green, backgroundColor: COLORS.greenSoft, borderWidth: 1, borderColor: COLORS.greenBorder, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: "hidden" },
  jvRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 7, borderTopWidth: 1, borderColor: COLORS.borderSubtle, gap: 8 },
  jvAcct: { flex: 1, fontSize: 13, fontWeight: "700", color: COLORS.ink },
  jvDr: { fontSize: 13, fontWeight: "900", color: COLORS.navy },
  jvCr: { fontSize: 13, fontWeight: "900", color: COLORS.green },
  btnRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  pushBtn: { flexGrow: 1, minHeight: 46, borderRadius: 12, backgroundColor: COLORS.green, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  pushTxt: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "800" },
  erpLinkBtn: { minHeight: 46, borderRadius: 12, backgroundColor: COLORS.navySoft, borderWidth: 1.5, borderColor: COLORS.navyBorder, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  erpLinkTxt: { color: COLORS.navy, fontSize: 13.5, fontWeight: "800" },
  secHeader: { fontSize: 14, fontWeight: "800", color: COLORS.inkMuted, marginVertical: 6, marginLeft: 4 },
  badge: { fontSize: 11, fontWeight: "800", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, borderWidth: 1, overflow: "hidden" },
  badgeGreen: { color: COLORS.green, backgroundColor: COLORS.greenSoft, borderColor: COLORS.greenBorder },
  badgeOrange: { color: COLORS.orangeText, backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orangeBorder },
  amtTxt: { fontSize: 20, fontWeight: "900", color: COLORS.ink, marginTop: 2 },
  remSub: { fontSize: 12.5, fontWeight: "700", color: COLORS.inkMuted },
  metaTxt: { fontSize: 12.5, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 3 },
});
