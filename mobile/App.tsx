import React from "react";
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { HrmMobileProvider, useHrmMobile, HrmMobileTab } from "./src/context/HrmMobileContext";
import { WelcomeAuthScreen } from "./src/screens/WelcomeAuthScreen";
import { ExecutivePeopleScreen } from "./src/screens/ExecutivePeopleScreen";
import { AttendanceLeavesScreen } from "./src/screens/AttendanceLeavesScreen";
import { PayrollPayslipsScreen } from "./src/screens/PayrollPayslipsScreen";
import { LoansAdvancesSettlementsScreen } from "./src/screens/LoansAdvancesSettlementsScreen";
import { ErpFinanceBridgeScreen } from "./src/screens/ErpFinanceBridgeScreen";
import { COLORS } from "./src/theme/colors";

const TABS: { key: HrmMobileTab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "attendance", label: "Shifts" },
  { key: "payroll", label: "Payroll" },
  { key: "loans", label: "Loans/EOS" },
  { key: "erp", label: "ERP Sync" },
];

const MainHrmShell: React.FC = () => {
  const {
    isAuthenticated,
    isDemo,
    isOfflineMode,
    pendingOfflineCount,
    toggleOfflineMode,
    syncOfflineNow,
    companyName,
    activeTab,
    setActiveTab,
    signOut,
  } = useHrmMobile();

  if (!isAuthenticated) {
    return <WelcomeAuthScreen />;
  }

  return (
    <SafeAreaView style={styles.root}>
      {/* Detached Floating Rounded Pill Navbar (matches FieldZenPro, FzpERP & hrm.fieldzenpro.com) */}
      <View style={styles.pillShell}>
        <View style={styles.pillNav}>
          <View style={styles.hrBadge}>
            <Text style={styles.hrBadgeTxt}>HR</Text>
          </View>
          <Text style={styles.titleLine} numberOfLines={1}>
            <Text style={{ color: COLORS.navy }}>Enterprise</Text>
            <Text style={{ color: COLORS.green }}>HRM</Text>
            <Text style={styles.titleDot}> · </Text>
            <Text style={styles.companyTxt}>{companyName}</Text>
          </Text>

          <TouchableOpacity
            style={[styles.syncPill, isOfflineMode && styles.offlinePill]}
            onPress={() => (isOfflineMode ? toggleOfflineMode() : pendingOfflineCount > 0 ? syncOfflineNow() : toggleOfflineMode())}
          >
            <Text style={[styles.syncTxt, isOfflineMode && styles.offlineTxt]} numberOfLines={1}>
              {isOfflineMode
                ? `Offline${pendingOfflineCount > 0 ? ` (${pendingOfflineCount})` : ""}`
                : pendingOfflineCount > 0
                ? `Sync (${pendingOfflineCount})`
                : "Offline Ready"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.outBtn, isDemo && styles.signInBtn]} onPress={signOut}>
            <Text style={[styles.outTxt, isDemo && styles.signInTxt]} numberOfLines={1}>
              {isDemo ? "Sign In" : "Exit"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isOfflineMode && (
        <View style={styles.offlineBannerWrap}>
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerTxt} numberOfLines={2}>
              Working Offline — shift punches, leave approvals, advances, and payroll actions save on your phone and sync automatically when signal returns.
            </Text>
            <TouchableOpacity style={styles.reconnectBtn} onPress={toggleOfflineMode}>
              <Text style={styles.reconnectTxt}>Reconnect</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.screenWrap}>
        {activeTab === "overview" && <ExecutivePeopleScreen />}
        {activeTab === "attendance" && <AttendanceLeavesScreen />}
        {activeTab === "payroll" && <PayrollPayslipsScreen />}
        {activeTab === "loans" && <LoansAdvancesSettlementsScreen />}
        {activeTab === "erp" && <ErpFinanceBridgeScreen />}
      </View>

      <View style={styles.bottomOuter}>
        <View style={styles.bottomBar}>
          {TABS.map((t) => (
            <TouchableOpacity key={t.key} style={[styles.navBtn, activeTab === t.key && styles.navBtnActive]} onPress={() => setActiveTab(t.key)}>
              <Text style={[styles.navTxt, activeTab === t.key && styles.navTxtActive]} numberOfLines={1}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <HrmMobileProvider>
      <StatusBar style="dark" />
      <MainHrmShell />
    </HrmMobileProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.slate50 },
  pillShell: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: COLORS.slate50,
    alignItems: "center",
  },
  pillNav: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    maxWidth: 960,
    height: 52,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: 7,
  },
  hrBadge: { width: 32, height: 32, borderRadius: 999, backgroundColor: COLORS.navy, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  hrBadgeTxt: { color: "#FFFFFF", fontWeight: "900", fontSize: 11.5 },
  titleLine: { flex: 1, fontSize: 15, fontWeight: "900", minWidth: 0 },
  titleDot: { color: COLORS.inkMuted, fontWeight: "700" },
  companyTxt: { color: COLORS.ink, fontWeight: "800", fontSize: 13.5 },
  syncPill: { backgroundColor: COLORS.greenSoft, borderWidth: 1, borderColor: COLORS.greenBorder, paddingHorizontal: 10, height: 34, borderRadius: 999, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  syncTxt: { color: COLORS.green, fontSize: 11.5, fontWeight: "800" },
  offlinePill: { backgroundColor: COLORS.amberSoft, borderColor: COLORS.amber },
  offlineTxt: { color: COLORS.amber },
  outBtn: { paddingHorizontal: 12, height: 34, borderRadius: 999, backgroundColor: COLORS.slate100, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  outTxt: { color: COLORS.inkSecondary, fontSize: 12.5, fontWeight: "800" },
  signInBtn: { backgroundColor: COLORS.navySoft, borderWidth: 1.5, borderColor: COLORS.navyBorder },
  signInTxt: { color: COLORS.navy, fontWeight: "800" },
  offlineBannerWrap: { paddingHorizontal: 12, paddingBottom: 4, alignItems: "center" },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
    maxWidth: 760,
    backgroundColor: COLORS.amberSoft,
    borderWidth: 1.5,
    borderColor: COLORS.amber,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  offlineBannerTxt: { flex: 1, fontSize: 12, fontWeight: "700", color: COLORS.ink, lineHeight: 17 },
  reconnectBtn: { backgroundColor: COLORS.amber, paddingHorizontal: 11, height: 32, borderRadius: 999, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  reconnectTxt: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "800" },
  screenWrap: { flex: 1, width: "100%", maxWidth: 960, alignSelf: "center" },
  bottomOuter: { borderTopWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.white, alignItems: "center" },
  bottomBar: {
    flexDirection: "row",
    width: "100%",
    maxWidth: 960,
    padding: 8,
    gap: 6,
    backgroundColor: COLORS.white,
  },
  navBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  navBtnActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  navTxt: { fontSize: 12, fontWeight: "800", color: COLORS.inkSecondary },
  navTxtActive: { color: "#FFFFFF" },
});
