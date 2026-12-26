import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { COLORS } from "../theme/colors";
import { useHrmMobile } from "../context/HrmMobileContext";
import { hrmMobileApi, HRM_DEMO_ROLES, HrmRoleKey } from "../api/hrmMobileApi";

export const WelcomeAuthScreen: React.FC = () => {
  const { startInstantDemo, signIn } = useHrmMobile();
  const [mode, setMode] = useState<"instant" | "login" | "signup" | "forgot">("instant");
  const [selectedDemoRole, setSelectedDemoRole] = useState<HrmRoleKey>("HR Manager");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSignIn = async (customEmail?: string, customPass?: string) => {
    const e = (customEmail ?? email).trim();
    const p = customPass ?? password;
    if (!e.includes("@") || p.length < 6) {
      setError("Enter a valid work email and password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await signIn(e, p);
    } catch (err: any) {
      setError(err?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    setError("");
    setInfo("");
    if (!fullName.trim() || !email.includes("@") || password.length < 6) {
      setError("Enter your full name, work email, and a password (6+ characters).");
      return;
    }
    if (password !== (confirmPassword || password)) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await hrmMobileApi.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        confirmPassword: confirmPassword || password,
      });
      setInfo("Enterprise HRM account created! Sign in below.");
      setMode("login");
    } catch (err: any) {
      setError(err?.message || "Could not create HRM account.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    setError("");
    setInfo("");
    if (!email.includes("@")) {
      setError("Enter your work email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await hrmMobileApi.forgotPassword(email.trim());
      setInfo(res?.message || "Password reset instructions sent to your email.");
    } catch (err: any) {
      setError(err?.message || "Could not send reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Detached Floating Rounded Pill Navbar */}
      <View style={styles.pillBrandBar}>
        <View style={styles.brandLeft}>
          <View style={styles.brandIcon}>
            <Text style={styles.brandIconTxt}>HR</Text>
          </View>
          <Text style={styles.wordmark} numberOfLines={1}>
            <Text style={{ color: COLORS.navy }}>Enterprise</Text>
            <Text style={{ color: COLORS.green }}>HRM</Text>
          </Text>
        </View>
        <View style={styles.brandRightRow}>
          {mode !== "login" && (
            <TouchableOpacity
              style={styles.topSignInBtn}
              onPress={() => {
                setMode("login");
                setError("");
                setInfo("");
              }}
            >
              <Text style={styles.topSignInTxt}>Sign In</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.topStartPill} onPress={() => startInstantDemo(selectedDemoRole)}>
            <Text style={styles.topStartPillTxt}>Start Free &rarr;</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.headline}>13-Step Statutory Payroll, Field Attendance &amp; 1-Click ERP Ledger Sync.</Text>
      <Text style={styles.subhead}>
        Run Enterprise HRM completely standalone on your phone, or connect it to FzpERP so attendance, loans, settlements, and balanced payroll vouchers reconcile in one tap.
      </Text>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, mode === "instant" && styles.tabBtnActive]}
          onPress={() => {
            setMode("instant");
            setError("");
            setInfo("");
          }}
        >
          <Text style={[styles.tabTxt, mode === "instant" && styles.tabTxtActive]}>Instant Sandbox</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, (mode === "login" || mode === "forgot") && styles.tabBtnActive]}
          onPress={() => {
            setMode("login");
            setError("");
            setInfo("");
          }}
        >
          <Text style={[styles.tabTxt, (mode === "login" || mode === "forgot") && styles.tabTxtActive]}>Sign In &amp; Roles</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, mode === "signup" && styles.tabBtnActive]}
          onPress={() => {
            setMode("signup");
            setError("");
            setInfo("");
          }}
        >
          <Text style={[styles.tabTxt, mode === "signup" && styles.tabTxtActive]}>Create Account</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorBox}>{error}</Text> : null}
      {info ? <Text style={styles.infoBox}>{info}</Text> : null}

      {mode === "instant" && (
        <View style={styles.card}>
          <Text style={styles.badge}>ZERO SIGNUP WALL · STANDALONE OR CONNECTED</Text>
          <Text style={styles.cardTitle}>Test Enterprise HRM Immediately</Text>
          <Text style={styles.cardBody}>
            Choose a role perspective below and open a preloaded HR &amp; Payroll workspace with 6 employees, mobile shift punch, leave approvals, 13-step payslips, loans, EOS settlements, and double-entry FzpERP voucher sync:
          </Text>

          <View style={styles.roleGrid}>
            {HRM_DEMO_ROLES.map((r) => {
              const active = selectedDemoRole === r.role;
              return (
                <TouchableOpacity
                  key={r.role}
                  style={[styles.roleChip, active && styles.roleChipActive]}
                  onPress={() => setSelectedDemoRole(r.role)}
                >
                  <Text style={[styles.roleTitle, active && { color: "#FFFFFF" }]}>{r.role}</Text>
                  <Text style={[styles.roleSub, active && { color: "#DBEAFE" }]}>{r.desc}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.orangeBtn} onPress={() => startInstantDemo(selectedDemoRole)}>
            <Text style={styles.orangeBtnTxt}>Open Live HRM Workspace ({selectedDemoRole}) &rarr;</Text>
          </TouchableOpacity>
        </View>
      )}

      {mode === "login" && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sign In to Enterprise HRM</Text>
          <Text style={styles.smallHint}>1-Tap Cloud Role Switcher (pre-fills live demo account):</Text>
          <View style={styles.roleGrid}>
            {HRM_DEMO_ROLES.map((r) => (
              <TouchableOpacity
                key={r.email}
                style={styles.roleChip}
                disabled={loading}
                onPress={() => {
                  setEmail(r.email);
                  setPassword("Demo@1234");
                  setError("");
                }}
              >
                <Text style={styles.roleTitle}>{r.role}</Text>
                <Text style={styles.roleSub} numberOfLines={1}>{r.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Work Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="hr@company.com"
            placeholderTextColor={COLORS.inkMuted}
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Enter password"
            placeholderTextColor={COLORS.inkMuted}
          />
          <TouchableOpacity style={styles.navyBtn} onPress={() => handleSignIn()} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.navyBtnTxt}>Sign In to Cloud HRM</Text>}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.linkBtn}
            onPress={() => {
              setMode("forgot");
              setError("");
              setInfo("");
            }}
          >
            <Text style={styles.linkTxt}>Forgot password?</Text>
          </TouchableOpacity>
        </View>
      )}

      {mode === "forgot" && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Reset Password</Text>
          <Text style={styles.label}>Work Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="hr@company.com"
            placeholderTextColor={COLORS.inkMuted}
          />
          <TouchableOpacity style={styles.navyBtn} onPress={handleForgot} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.navyBtnTxt}>Send Reset Link</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkBtn} onPress={() => setMode("login")}>
            <Text style={styles.linkTxt}>Back to Sign In</Text>
          </TouchableOpacity>
        </View>
      )}

      {mode === "signup" && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create Enterprise HRM Account</Text>
          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Full name" placeholderTextColor={COLORS.inkMuted} />
          <Text style={styles.label}>Work Email</Text>
          <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="hr@company.com" placeholderTextColor={COLORS.inkMuted} />
          <Text style={styles.label}>Password</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry placeholder="Strong password" placeholderTextColor={COLORS.inkMuted} />
          <Text style={styles.label}>Confirm Password</Text>
          <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="Confirm password" placeholderTextColor={COLORS.inkMuted} />
          <TouchableOpacity style={[styles.orangeBtn, { marginTop: 18 }]} onPress={handleSignup} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.orangeBtnTxt}>Create HRM Account</Text>}
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.footerCopy}>&copy; 2026 Enterprise HRM &middot; Standalone or 1-Click Connected with FzpERP</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  container: { padding: 20, paddingTop: 52, width: "100%", maxWidth: 680, alignSelf: "center" },
  pillBrandBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 20,
    gap: 8,
  },
  brandLeft: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1, minWidth: 0 },
  brandRightRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 },
  brandIcon: { width: 36, height: 36, borderRadius: 999, backgroundColor: COLORS.navy, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  brandIconTxt: { color: "#FFF", fontWeight: "900", fontSize: 13 },
  wordmark: { fontSize: 19, fontWeight: "900", flexShrink: 1 },
  topSignInBtn: { height: 36, paddingHorizontal: 12, borderRadius: 999, backgroundColor: COLORS.navySoft, borderWidth: 1.5, borderColor: COLORS.navyBorder, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  topSignInTxt: { color: COLORS.navy, fontSize: 12.5, fontWeight: "800" },
  topStartPill: { height: 36, paddingHorizontal: 12, borderRadius: 999, backgroundColor: COLORS.navy, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  topStartPillTxt: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "800" },
  headline: { fontSize: 25, fontWeight: "800", color: COLORS.ink, lineHeight: 32, marginBottom: 10 },
  subhead: { fontSize: 14.5, color: COLORS.inkSecondary, lineHeight: 21, marginBottom: 18 },
  tabRow: { flexDirection: "row", backgroundColor: COLORS.slate100, borderRadius: 999, padding: 4, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 999, alignItems: "center", paddingHorizontal: 4 },
  tabBtnActive: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  tabTxt: { fontSize: 12.5, fontWeight: "700", color: COLORS.inkMuted },
  tabTxtActive: { color: COLORS.navy, fontWeight: "800" },
  infoBox: { backgroundColor: COLORS.greenSoft, color: COLORS.green, padding: 12, borderRadius: 12, fontWeight: "700", marginBottom: 14 },
  errorBox: { backgroundColor: COLORS.dangerSoft, color: COLORS.danger, padding: 12, borderRadius: 12, fontWeight: "700", marginBottom: 14 },
  card: { backgroundColor: COLORS.white, borderRadius: 18, padding: 20, borderWidth: 1.5, borderColor: COLORS.border },
  badge: { alignSelf: "flex-start", backgroundColor: COLORS.greenSoft, color: COLORS.green, fontSize: 10.5, fontWeight: "800", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, marginBottom: 10 },
  cardTitle: { fontSize: 21, fontWeight: "800", color: COLORS.ink, marginBottom: 6 },
  cardBody: { fontSize: 14, color: COLORS.inkSecondary, lineHeight: 20, marginBottom: 14 },
  smallHint: { fontSize: 12, fontWeight: "800", color: COLORS.inkMuted, marginBottom: 8 },
  roleGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  roleChip: { flexBasis: "47%", flexGrow: 1, padding: 10, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.slate50 },
  roleChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  roleTitle: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  roleSub: { fontSize: 11.5, fontWeight: "600", color: COLORS.inkMuted, marginTop: 2 },
  label: { fontSize: 13, fontWeight: "800", color: COLORS.ink, marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.ink, backgroundColor: COLORS.slate50 },
  orangeBtn: { backgroundColor: COLORS.orange, borderRadius: 14, minHeight: 54, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  orangeBtnTxt: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  navyBtn: { backgroundColor: COLORS.navy, borderRadius: 14, minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 16 },
  navyBtnTxt: { color: "#FFFFFF", fontSize: 15.5, fontWeight: "800" },
  linkBtn: { minHeight: 42, alignItems: "center", justifyContent: "center", marginTop: 6 },
  linkTxt: { color: COLORS.navy, fontSize: 14, fontWeight: "800" },
  footerCopy: { textAlign: "center", color: COLORS.inkMuted, fontSize: 12, fontWeight: "700", marginTop: 22, marginBottom: 12 },
});
