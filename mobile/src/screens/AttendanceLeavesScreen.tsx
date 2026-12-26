import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from "react-native";
import { COLORS } from "../theme/colors";
import { useHrmMobile } from "../context/HrmMobileContext";
import { HrmAttendanceRow } from "../api/hrmMobileApi";

const LEAVE_TYPES = ["Annual Paid Leave", "Paid Sick Leave", "Casual Leave"];

export const AttendanceLeavesScreen: React.FC = () => {
  const {
    activeRole,
    employees,
    attendance,
    leaves,
    myPunchedIn,
    myLastPunchTime,
    punchMyAttendance,
    markEmployeeAttendance,
    applyLeave,
    approveLeave,
  } = useHrmMobile();

  const [sub, setSub] = useState<"attendance" | "leaves">("attendance");

  // Mark Crew Attendance form
  const [showMarkForm, setShowMarkForm] = useState(false);
  const [markEmpId, setMarkEmpId] = useState<number>(employees[0]?.id || 101);
  const [markStatus, setMarkStatus] = useState<HrmAttendanceRow["status"]>("Present");
  const [markOt, setMarkOt] = useState("1.5");

  // Apply Leave form
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveType, setLeaveType] = useState(LEAVE_TYPES[0]);
  const [leaveDays, setLeaveDays] = useState("1");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [leaveReason, setLeaveReason] = useState("");

  const presentCnt = attendance.filter((a) => a.status === "Present").length;
  const lateCnt = attendance.filter((a) => a.status === "Late").length;
  const totalOt = attendance.reduce((s, a) => s + (a.otHours || 0), 0);
  const pendingLeavesCnt = leaves.filter((l) => l.status === "Pending").length;
  const canApprove = activeRole !== "Employee";

  const handleMarkCrew = async () => {
    await markEmployeeAttendance({
      employeeId: markEmpId,
      status: markStatus,
      otHours: parseFloat(markOt) || 0,
    });
    setShowMarkForm(false);
  };

  const handleApplyLeave = async () => {
    const d = parseFloat(leaveDays) || 1;
    await applyLeave({
      leaveTypeName: leaveType,
      startDate: new Date().toISOString().slice(0, 10),
      totalDays: d,
      isHalfDay,
      reason: leaveReason || "Personal scheduled leave",
    });
    setLeaveReason("");
    setShowLeaveForm(false);
    Alert.alert("Leave Submitted", "Your leave request has been routed for approval.");
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.subRow}>
        <TouchableOpacity style={[styles.subBtn, sub === "attendance" && styles.subBtnActive]} onPress={() => setSub("attendance")}>
          <Text style={[styles.subTxt, sub === "attendance" && { color: "#FFFFFF" }]}>Daily &amp; Field Punch ({attendance.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.subBtn, sub === "leaves" && styles.subBtnActive]} onPress={() => setSub("leaves")}>
          <Text style={[styles.subTxt, sub === "leaves" && { color: "#FFFFFF" }]}>
            Leaves{pendingLeavesCnt > 0 ? ` (${pendingLeavesCnt} Pending)` : ""}
          </Text>
        </TouchableOpacity>
      </View>

      {sub === "attendance" && (
        <>
          <View style={styles.kpiRow}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLbl}>ON TIME</Text>
              <Text style={[styles.kpiVal, { color: COLORS.green }]}>{presentCnt}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLbl}>LATE</Text>
              <Text style={[styles.kpiVal, { color: lateCnt > 0 ? COLORS.amber : COLORS.green }]}>{lateCnt}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLbl}>OVERTIME</Text>
              <Text style={[styles.kpiVal, { color: COLORS.navy }]}>{totalOt.toFixed(1)}h</Text>
            </View>
          </View>

          <View style={styles.headCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>SHIFTS &amp; FIELD ATTENDANCE</Text>
              <Text style={styles.title}>
                {myPunchedIn ? `Checked In (${myLastPunchTime})` : "Today's Shift Log"}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.greenPillBtn, myPunchedIn && { backgroundColor: COLORS.orange }]}
              onPress={async () => {
                const msg = await punchMyAttendance("Attendance Tab Punch");
                Alert.alert("Shift Punch", msg);
              }}
            >
              <Text style={styles.orangeBtnTxt}>{myPunchedIn ? "Punch Out" : "My Punch"}</Text>
            </TouchableOpacity>
            {canApprove && (
              <TouchableOpacity style={styles.orangeBtn} onPress={() => setShowMarkForm((v) => !v)}>
                <Text style={styles.orangeBtnTxt}>{showMarkForm ? "Close" : "+ Mark"}</Text>
              </TouchableOpacity>
            )}
          </View>

          {showMarkForm && (
            <View style={[styles.card, { borderColor: COLORS.navyBorder, borderWidth: 2 }]}>
              <Text style={styles.formTitle}>Mark Employee Attendance &amp; Overtime</Text>
              <Text style={styles.lbl}>Select Employee</Text>
              <View style={styles.chipRow}>
                {employees.map((e) => {
                  const sel = e.id === markEmpId;
                  return (
                    <TouchableOpacity key={e.id} style={[styles.chip, sel && styles.chipActive]} onPress={() => setMarkEmpId(e.id)}>
                      <Text style={[styles.chipTxt, sel && { color: "#FFFFFF" }]}>{e.fullName}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.lbl}>Attendance Status</Text>
              <View style={styles.chipRow}>
                {(["Present", "Late", "HalfDay", "Leave", "Absent"] as const).map((st) => {
                  const sel = markStatus === st;
                  return (
                    <TouchableOpacity key={st} style={[styles.chip, sel && styles.chipActive]} onPress={() => setMarkStatus(st)}>
                      <Text style={[styles.chipTxt, sel && { color: "#FFFFFF" }]}>{st}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.lbl}>Payable Overtime Hours</Text>
              <TextInput style={styles.input} value={markOt} onChangeText={setMarkOt} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={COLORS.inkMuted} />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleMarkCrew}>
                <Text style={styles.primaryTxt}>Save Shift Record</Text>
              </TouchableOpacity>
            </View>
          )}

          {attendance.map((row) => {
            const isPresent = row.status === "Present";
            const isLate = row.status === "Late";
            return (
              <View key={row.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.code}>{row.employeeCode} &middot; {row.departmentName}</Text>
                  <Text style={[styles.badge, isPresent ? styles.badgeGreen : isLate ? styles.badgeOrange : styles.badgeNavy]}>
                    {row.status}{row.otHours > 0 ? ` · +${row.otHours}h OT` : ""}
                  </Text>
                </View>
                <Text style={styles.empTxt}>{row.employeeName}</Text>
                <Text style={styles.metaTxt}>{row.shiftName}</Text>
                <Text style={styles.timeLine}>
                  In: {row.timeIn || "—"} &middot; Out: {row.timeOut || "—"} &middot; Work: {row.workHours}h
                </Text>
              </View>
            );
          })}
        </>
      )}

      {sub === "leaves" && (
        <>
          <View style={styles.headCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>HOLIDAY-AWARE BUSINESS LEAVES</Text>
              <Text style={styles.title}>Leave Requests ({leaves.length})</Text>
            </View>
            <TouchableOpacity style={styles.orangeBtn} onPress={() => setShowLeaveForm((v) => !v)}>
              <Text style={styles.orangeBtnTxt}>{showLeaveForm ? "Close" : "+ Apply Leave"}</Text>
            </TouchableOpacity>
          </View>

          {showLeaveForm && (
            <View style={[styles.card, { borderColor: COLORS.navyBorder, borderWidth: 2 }]}>
              <Text style={styles.formTitle}>Apply for Paid or Half-Day Leave</Text>
              <Text style={styles.lbl}>Leave Category</Text>
              <View style={styles.chipRow}>
                {LEAVE_TYPES.map((lt) => {
                  const sel = leaveType === lt;
                  return (
                    <TouchableOpacity key={lt} style={[styles.chip, sel && styles.chipActive]} onPress={() => setLeaveType(lt)}>
                      <Text style={[styles.chipTxt, sel && { color: "#FFFFFF" }]}>{lt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={[styles.chipRow, { marginTop: 10 }]}>
                <TouchableOpacity style={[styles.chip, !isHalfDay && styles.chipActive]} onPress={() => setIsHalfDay(false)}>
                  <Text style={[styles.chipTxt, !isHalfDay && { color: "#FFFFFF" }]}>Full Day(s)</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.chip, isHalfDay && styles.chipActive]} onPress={() => setIsHalfDay(true)}>
                  <Text style={[styles.chipTxt, isHalfDay && { color: "#FFFFFF" }]}>Half Day (0.5d)</Text>
                </TouchableOpacity>
              </View>
              {!isHalfDay && (
                <>
                  <Text style={styles.lbl}>Number of Business Days</Text>
                  <TextInput style={styles.input} value={leaveDays} onChangeText={setLeaveDays} keyboardType="number-pad" placeholder="1" placeholderTextColor={COLORS.inkMuted} />
                </>
              )}
              <Text style={styles.lbl}>Reason / Handover Notes</Text>
              <TextInput style={styles.input} value={leaveReason} onChangeText={setLeaveReason} placeholder="e.g. Family travel or medical visit" placeholderTextColor={COLORS.inkMuted} />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleApplyLeave}>
                <Text style={styles.primaryTxt}>Submit Leave Request</Text>
              </TouchableOpacity>
            </View>
          )}

          {leaves.map((lv) => {
            const approved = lv.status === "Approved";
            return (
              <View key={lv.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.code}>{lv.employeeCode} &middot; {lv.leaveTypeName}</Text>
                  <Text style={[styles.badge, approved ? styles.badgeGreen : styles.badgeOrange]}>{lv.status}</Text>
                </View>
                <Text style={styles.empTxt}>{lv.employeeName}</Text>
                <Text style={styles.metaTxt}>
                  {lv.totalDays} day(s) &middot; {lv.startDate} &middot; {lv.reason}
                </Text>

                {!approved && canApprove && (
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={async () => {
                      await approveLeave(lv.id);
                      Alert.alert("Leave Approved", `Approved ${lv.leaveTypeName} for ${lv.employeeName}.`);
                    }}
                  >
                    <Text style={styles.approveTxt}>Approve Leave Request</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 12, paddingBottom: 30, width: "100%", maxWidth: 760, alignSelf: "center" },
  subRow: { flexDirection: "row", backgroundColor: COLORS.slate100, borderRadius: 999, padding: 3, borderWidth: 1, borderColor: COLORS.border, marginBottom: 12 },
  subBtn: { flex: 1, height: 42, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  subBtnActive: { backgroundColor: COLORS.navy },
  subTxt: { fontSize: 13, fontWeight: "800", color: COLORS.ink },
  kpiRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  kpiCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 14, padding: 11, borderWidth: 1.5, borderColor: COLORS.border },
  kpiLbl: { fontSize: 10, fontWeight: "800", color: COLORS.inkMuted },
  kpiVal: { fontSize: 20, fontWeight: "900", marginTop: 2 },
  headCard: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  kicker: { fontSize: 10, fontWeight: "900", color: COLORS.orangeText, letterSpacing: 0.6 },
  title: { fontSize: 19, fontWeight: "800", color: COLORS.ink },
  greenPillBtn: { backgroundColor: COLORS.green, paddingHorizontal: 13, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  orangeBtn: { backgroundColor: COLORS.orange, paddingHorizontal: 13, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  orangeBtnTxt: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 10 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  code: { flex: 1, fontSize: 13, fontWeight: "800", color: COLORS.navy },
  badge: { fontSize: 11, fontWeight: "800", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, borderWidth: 1, overflow: "hidden" },
  badgeNavy: { color: COLORS.navy, backgroundColor: COLORS.navySoft, borderColor: COLORS.navyBorder },
  badgeGreen: { color: COLORS.green, backgroundColor: COLORS.greenSoft, borderColor: COLORS.greenBorder },
  badgeOrange: { color: COLORS.orangeText, backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orangeBorder },
  empTxt: { fontSize: 17, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  metaTxt: { fontSize: 13, fontWeight: "600", color: COLORS.inkSecondary, marginTop: 2 },
  timeLine: { fontSize: 12.5, fontWeight: "800", color: COLORS.navy, marginTop: 5 },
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
