/**
 * StaffMyAttendance — Personal Attendance Ledger & Leave Application
 *
 * Modern minimalist teacher attendance interface:
 * • Today's Check-in details & shift progress
 * • Annual leave balances (Casual, Medical, Duty)
 * • Quick "Apply Leave" modal
 * • Personal attendance history ledger
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import {
  Clock,
  CalendarDays,
  CheckCircle2,
  Plus,
  X,
  Check,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import ResponsiveModal from '@/components/responsive/ResponsiveModal';
import { useAuth } from '@/lib/AuthProvider';
import { supabase } from '@/lib/supabaseClient';

interface AttendanceLog {
  date: string;
  day: string;
  checkIn: string;
  checkOut: string;
  status: 'present' | 'late' | 'leave';
  hours: string;
}

const SAMPLE_LOGS: AttendanceLog[] = [
  { date: '18 Nov', day: 'Wed', checkIn: '08:12 AM', checkOut: '03:45 PM', status: 'present', hours: '7h 33m' },
  { date: '17 Nov', day: 'Tue', checkIn: '08:15 AM', checkOut: '03:50 PM', status: 'present', hours: '7h 35m' },
  { date: '16 Nov', day: 'Mon', checkIn: '08:08 AM', checkOut: '03:40 PM', status: 'present', hours: '7h 32m' },
  { date: '14 Nov', day: 'Sat', checkIn: '08:25 AM', checkOut: '01:30 PM', status: 'late', hours: '5h 05m' },
  { date: '13 Nov', day: 'Fri', checkIn: '08:10 AM', checkOut: '03:45 PM', status: 'present', hours: '7h 35m' },
];

export default function StaffMyAttendance() {
  const { profile } = useAuth();
  const { isTabletOrDesktop, isSmallMobile } = useResponsive();
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [leaveReason, setLeaveReason] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState(false);
  const [logs, setLogs] = useState<AttendanceLog[]>(SAMPLE_LOGS);

  const loadAttendance = async () => {
    if (!profile?.id) return;
    try {
      const { data } = await supabase
        .from('attendance')
        .select('*')
        .eq('staff_id', profile.id)
        .order('date', { ascending: false });

      if (data && data.length > 0) {
        const mapped = data.map((d: any) => {
          const dt = new Date(d.date);
          const cin = d.check_in_time ? new Date(d.check_in_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
          const cout = d.check_out_time ? new Date(d.check_out_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
          return {
            date: dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
            day: dt.toLocaleDateString('en-IN', { weekday: 'short' }),
            checkIn: cin,
            checkOut: cout,
            status: (d.status === 'present' ? 'present' : (d.status === 'half_day' ? 'late' : 'leave')) as 'present' | 'late' | 'leave',
            hours: d.check_out_time ? 'Completed' : 'In progress',
          };
        });
        setLogs(mapped);
      }
    } catch (e) {
      console.log('Error fetching attendance logs:', e);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [profile]);

  const handleApplyLeave = async () => {
    setSubmittedMessage(true);
    if (profile?.id) {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        await supabase.from('leave_requests').insert({
          staff_id: profile.id,
          leave_type: leaveType.toLowerCase().replace(' leave', '').trim(),
          start_date: todayStr,
          end_date: todayStr,
          reason: leaveReason || 'Personal Leave',
        });
      } catch (err) {
        console.log('Error persisting leave request:', err);
      }
    }
    setTimeout(() => {
      setSubmittedMessage(false);
      setShowLeaveModal(false);
      setLeaveReason('');
    }, 1200);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer>
          {/* ── Subheader ──────────────────────── */}
          <View style={[styles.headerRow, isSmallMobile && styles.headerRowColumn]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>My Attendance</Text>
              <Text style={styles.subText}>Personal attendance records & leave balance</Text>
            </View>

            <View style={[styles.headerButtonsRow, isSmallMobile && styles.headerButtonsRowFull]}>
              <TouchableOpacity
                style={[styles.applyLeaveBtn, isSmallMobile && { flex: 1 }]}
                onPress={() => setShowLeaveModal(true)}
                activeOpacity={0.8}
              >
                <Plus size={15} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.applyLeaveBtnText}>Apply Leave</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Responsive Layout: 2 columns on tablet/desktop, 1 column on mobile */}
          <View style={[styles.mainLayout, isTabletOrDesktop && styles.desktopLayout]}>
            {/* Left Column: Today's Status & Balances */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Today's Check-In Status ───────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.titleRow}>
                    <Clock size={18} color={DT.color.primary} strokeWidth={2} />
                    <Text style={styles.cardTitle}>Today's Status</Text>
                  </View>
                  <View style={styles.statusPill}>
                    <CheckCircle2 size={13} color={DT.color.success} strokeWidth={2.4} />
                    <Text style={styles.statusPillText}>Verified Present</Text>
                  </View>
                </View>

                <View style={styles.timesRow}>
                  <View style={styles.timeCell}>
                    <Text style={styles.timeLabel}>Check-In</Text>
                    <Text style={styles.timeVal}>08:14 AM</Text>
                    <Text style={styles.timeSub}>On-Time (Gate 01)</Text>
                  </View>
                  <View style={styles.timeCell}>
                    <Text style={styles.timeLabel}>Shift Closes</Text>
                    <Text style={styles.timeVal}>02:30 PM</Text>
                    <Text style={styles.timeSub}>Standard Duty</Text>
                  </View>
                  <View style={styles.timeCell}>
                    <Text style={styles.timeLabel}>Duty Duration</Text>
                    <Text style={styles.timeVal}>6h 30m</Text>
                    <Text style={styles.timeSub}>Full Academic Shift</Text>
                  </View>
                </View>
              </View>

              {/* ── Annual Leave Balances ─────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.titleRow}>
                    <CalendarDays size={18} color={DT.color.primary} strokeWidth={2} />
                    <Text style={styles.cardTitle}>Annual Leave Balances</Text>
                  </View>
                </View>

                <View style={styles.leaveGrid}>
                  <View style={styles.leaveBox}>
                    <Text style={styles.leaveBoxLabel}>Casual Leave</Text>
                    <Text style={[styles.leaveBoxVal, { color: DT.color.primary }]}>8<Text style={styles.leaveBoxMax}> / 12</Text></Text>
                    <Text style={styles.leaveBoxSub}>4 used</Text>
                  </View>
                  <View style={styles.leaveBox}>
                    <Text style={styles.leaveBoxLabel}>Medical Leave</Text>
                    <Text style={[styles.leaveBoxVal, { color: DT.color.info }]}>10<Text style={styles.leaveBoxMax}> / 10</Text></Text>
                    <Text style={styles.leaveBoxSub}>Full balance</Text>
                  </View>
                  <View style={styles.leaveBox}>
                    <Text style={styles.leaveBoxLabel}>Duty / Exam</Text>
                    <Text style={[styles.leaveBoxVal, { color: DT.color.accentDark }]}>2</Text>
                    <Text style={styles.leaveBoxSub}>Sanctioned</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Right Column: Attendance History Log */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Attendance History</Text>
                  <Text style={styles.cardSubtitle}>October 2026</Text>
                </View>

                {logs.map((log, idx) => {
                  const isPresent = log.status === 'present';
                  const isLate = log.status === 'late';
                  return (
                    <View key={idx} style={[styles.logRow, idx > 0 && styles.rowBorder]}>
                      <View style={styles.logDateGroup}>
                        <Text style={styles.logDate}>{log.date}</Text>
                        <Text style={styles.logDay}>{log.day}</Text>
                      </View>

                      <View style={styles.logTimes}>
                        <Text style={styles.logInTime}>In: {log.checkIn}</Text>
                        <Text style={styles.logOutTime}>{log.checkOut !== '—' ? `Out: ${log.checkOut}` : 'Active'}</Text>
                      </View>

                      <View style={styles.logStatus}>
                        <View
                          style={[
                            styles.logBadge,
                            isPresent
                              ? { backgroundColor: DT.color.successBg }
                              : isLate
                              ? { backgroundColor: DT.color.warningBg }
                              : { backgroundColor: DT.color.infoBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.logBadgeText,
                              isPresent
                                ? { color: DT.color.success }
                                : isLate
                                ? { color: DT.color.warning }
                                : { color: DT.color.info },
                            ]}
                          >
                            {isPresent ? 'Present' : isLate ? 'Late' : 'Leave'}
                          </Text>
                        </View>
                        <Text style={styles.logHours}>{log.hours}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </ResponsiveContainer>
      </ScrollView>

      {/* ── Apply Leave Responsive Modal ──────────────── */}
      <ResponsiveModal
        visible={showLeaveModal}
        onClose={() => setShowLeaveModal(false)}
        title="Apply for Leave"
        maxWidth={460}
      >
        {submittedMessage ? (
          <View style={styles.successState}>
            <CheckCircle2 size={40} color={DT.color.success} />
            <Text style={styles.successTitle}>Leave Application Submitted</Text>
            <Text style={styles.successDesc}>Your request has been forwarded to the Principal for review.</Text>
          </View>
        ) : (
          <View style={styles.modalBody}>
            <Text style={styles.modalLabel}>Leave Category</Text>
            <View style={styles.typeSelectorRow}>
              {['Casual Leave', 'Medical Leave'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[styles.typeBtn, leaveType === type && styles.typeBtnActive]}
                  onPress={() => setLeaveType(type)}
                >
                  <Text style={[styles.typeBtnText, leaveType === type && styles.typeBtnTextActive]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Reason for Leave</Text>
            <TextInput
              style={styles.reasonInput}
              placeholder="Enter reason for leave (e.g. family function, medical appointment)..."
              placeholderTextColor={DT.color.textMuted}
              value={leaveReason}
              onChangeText={setLeaveReason}
              multiline
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setShowLeaveModal(false)}
              >
                <Text style={styles.cancelModalBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.submitModalBtn}
                onPress={handleApplyLeave}
              >
                <Check size={16} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.submitModalBtnText}>Submit Application</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ResponsiveModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DT.color.background,
  },
  content: {
    padding: DT.spacing.md,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DT.spacing.md,
  },
  headerRowColumn: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: DT.spacing.sm,
  },
  headerButtonsRowFull: {
    width: '100%',
  },
  mainLayout: {
    gap: DT.spacing.md,
  },
  desktopLayout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  column: {
    width: '100%',
  },
  desktopColumn: {
    flex: 1,
  },
  sectionTitle: {
    ...DT.font.h2,
    color: DT.color.textPrimary,
  },
  subText: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    marginTop: 1,
  },
  headerButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  applyLeaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DT.color.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: DT.radius.md,
  },
  applyLeaveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  card: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    marginBottom: DT.spacing.md,
    ...DT.shadow.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DT.spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  cardSubtitle: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: DT.color.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: DT.color.success,
  },
  timesRow: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
    marginTop: DT.spacing.xs,
  },
  timeCell: {
    flex: 1,
    backgroundColor: DT.color.surfaceDim,
    padding: DT.spacing.sm,
    borderRadius: DT.radius.md,
  },
  timeLabel: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 10,
  },
  timeVal: {
    fontSize: 16,
    fontWeight: '800',
    color: DT.color.textPrimary,
    marginVertical: 2,
  },
  timeSub: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 10,
  },
  leaveGrid: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
  },
  leaveBox: {
    flex: 1,
    backgroundColor: DT.color.surfaceDim,
    padding: DT.spacing.sm,
    borderRadius: DT.radius.md,
    alignItems: 'center',
  },
  leaveBoxLabel: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 11,
  },
  leaveBoxVal: {
    fontSize: 18,
    fontWeight: '800',
    marginVertical: 2,
  },
  leaveBoxMax: {
    fontSize: 11,
    color: DT.color.textMuted,
  },
  leaveBoxSub: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 10,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  logDateGroup: {
    width: 60,
  },
  logDate: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  logDay: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
  },
  logTimes: {
    flex: 1,
    paddingHorizontal: DT.spacing.sm,
  },
  logInTime: {
    ...DT.font.bodySm,
    color: DT.color.textPrimary,
    fontSize: 12,
  },
  logOutTime: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
  },
  logStatus: {
    alignItems: 'flex-end',
    gap: 2,
  },
  logBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
  },
  logBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  logHours: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 10,
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: DT.spacing.lg,
  },
  modalCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.xl,
    padding: DT.spacing.lg,
    width: '100%',
    maxWidth: 440,
    ...DT.shadow.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DT.spacing.md,
    paddingBottom: DT.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: DT.color.borderLight,
  },
  modalTitle: {
    ...DT.font.h3,
    color: DT.color.textPrimary,
  },
  modalBody: {
    gap: DT.spacing.sm,
  },
  modalLabel: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    fontWeight: '600',
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
    marginBottom: DT.spacing.xs,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: DT.radius.md,
    backgroundColor: DT.color.surfaceDim,
    alignItems: 'center',
  },
  typeBtnActive: {
    backgroundColor: DT.color.primaryLight,
  },
  typeBtnText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
  },
  typeBtnTextActive: {
    color: DT.color.primary,
    fontWeight: '700',
  },
  reasonInput: {
    backgroundColor: DT.color.surfaceDim,
    borderRadius: DT.radius.md,
    padding: DT.spacing.sm,
    height: 72,
    textAlignVertical: 'top',
    ...DT.font.bodySm,
    color: DT.color.textPrimary,
    borderWidth: 1,
    borderColor: DT.color.border,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: DT.spacing.sm,
    marginTop: DT.spacing.sm,
  },
  cancelModalBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: DT.radius.md,
    borderWidth: 1,
    borderColor: DT.color.border,
  },
  cancelModalBtnText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
  },
  submitModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DT.color.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: DT.radius.md,
  },
  submitModalBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  successState: {
    alignItems: 'center',
    paddingVertical: DT.spacing.lg,
    gap: 8,
  },
  successTitle: {
    ...DT.font.h3,
    color: DT.color.textPrimary,
  },
  successDesc: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    textAlign: 'center',
  },
});
