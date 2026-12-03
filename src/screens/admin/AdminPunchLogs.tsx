/**
 * AdminPunchLogs — Attendance & Duty Logs
 *
 * Modern minimalist attendance audit interface:
 * • Date navigation bar (Previous, Next, Today picker)
 * • Cadre summary chips: Present (138), Late (6), Leave (4), Absent (2)
 * • Pending Leave Requests Approval banner
 * • Clean gate transit timeline
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Clock,
  CalendarDays,
  XCircle,
  Check,
  X,
  RotateCw,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import ResponsiveGrid from '@/components/responsive/ResponsiveGrid';
import { supabase } from '@/lib/supabaseClient';

interface PunchRecord {
  id: string;
  name: string;
  role: string;
  time: string;
  direction: 'IN' | 'OUT';
  terminal: string;
  status: 'on-time' | 'late' | 'early-exit';
}

const SAMPLE_PUNCHES: PunchRecord[] = [
  {
    id: 'p1',
    name: 'Rajvi Zinzuvadiya',
    role: 'PGT Physics',
    time: '08:14 AM',
    direction: 'IN',
    terminal: 'Gate 01 (Main)',
    status: 'on-time',
  },
  {
    id: 'p2',
    name: 'Janvi Vadoliya',
    role: 'TGT English',
    time: '08:19 AM',
    direction: 'IN',
    terminal: 'Gate 01 (Main)',
    status: 'on-time',
  },
  {
    id: 'p3',
    name: 'Pramod Trivedi',
    role: 'PGT Mathematics',
    time: '08:34 AM',
    direction: 'IN',
    terminal: 'Gate 02 (Staff)',
    status: 'late',
  },
  {
    id: 'p4',
    name: 'Prinsi Moliya',
    role: 'PRT Hindi',
    time: '08:05 AM',
    direction: 'IN',
    terminal: 'Gate 01 (Main)',
    status: 'on-time',
  },
  {
    id: 'p5',
    name: 'Alok Nath Mukherjee',
    role: 'PGT Chemistry',
    time: '07:50 AM',
    direction: 'IN',
    terminal: 'Gate 01 (Main)',
    status: 'on-time',
  },
];

export default function AdminPunchLogs() {
  const { isSmallMobile, isTabletOrDesktop, gutter } = useResponsive();
  const [leaveStatus, setLeaveStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [punches, setPunches] = useState<PunchRecord[]>(SAMPLE_PUNCHES);
  const [loading, setLoading] = useState(false);

  const loadPunches = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('attendance')
        .select('*')
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        const mapped: PunchRecord[] = data.map((d: any) => {
          const profile = d.profiles || {};
          const dt = d.check_in_time ? new Date(d.check_in_time) : new Date();
          const timeStr = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
          const isLate = d.status === 'half_day' || (dt.getHours() === 8 && dt.getMinutes() > 20) || dt.getHours() > 8;
          return {
            id: d.id,
            name: profile.full_name || d.full_name || 'Faculty Member',
            role: profile.designation || d.department || 'Academic Staff',
            time: timeStr,
            direction: 'IN',
            terminal: d.terminal_id || 'Gate 01 (Main)',
            status: isLate ? 'late' : 'on-time',
          };
        });
        setPunches(mapped);
      }
    } catch (e) {
      console.log('Error loading dynamic punches:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPunches();
  }, []);

  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer>
          {/* ── Header ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Attendance Logs</Text>
            <Text style={styles.subText}>Daily campus gate transit & leave approvals</Text>
          </View>

          {/* ── Date Navigator ──────────────── */}
          <View style={styles.dateNavCard}>
            <TouchableOpacity style={styles.dateArrowBtn} activeOpacity={0.7}>
              <ChevronLeft size={18} color={DT.color.textSecondary} strokeWidth={2} />
            </TouchableOpacity>

            <View style={styles.dateDisplay}>
              <Calendar size={16} color={DT.color.primary} strokeWidth={2} />
              <Text style={styles.dateDisplayText}>Today, {todayStr}</Text>
            </View>

            <TouchableOpacity style={styles.dateArrowBtn} activeOpacity={0.7}>
              <ChevronRight size={18} color={DT.color.textSecondary} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          {/* ── Cadre Status Tiles ──────────────── */}
          <ResponsiveGrid
            columns={isSmallMobile ? 2 : isTabletOrDesktop ? 4 : 4}
            gap={DT.spacing.xs}
            style={styles.overviewGrid}
          >
            <View style={[styles.overviewTile, { backgroundColor: DT.color.successBg }]}>
              <View style={styles.tileHeader}>
                <Text style={styles.tileLabel}>Present</Text>
                <CheckCircle2 size={14} color={DT.color.success} strokeWidth={2} />
              </View>
              <Text style={[styles.tileBig, { color: DT.color.success }]}>138</Text>
              <Text style={styles.tileSub}>92% on time</Text>
            </View>

            <View style={[styles.overviewTile, { backgroundColor: DT.color.warningBg }]}>
              <View style={styles.tileHeader}>
                <Text style={styles.tileLabel}>Late</Text>
                <Clock size={14} color={DT.color.warning} strokeWidth={2} />
              </View>
              <Text style={[styles.tileBig, { color: DT.color.warning }]}>6</Text>
              <Text style={styles.tileSub}>Grace 15m</Text>
            </View>

            <View style={[styles.overviewTile, { backgroundColor: DT.color.infoBg }]}>
              <View style={styles.tileHeader}>
                <Text style={styles.tileLabel}>Leave</Text>
                <CalendarDays size={14} color={DT.color.info} strokeWidth={2} />
              </View>
              <Text style={[styles.tileBig, { color: DT.color.info }]}>4</Text>
              <Text style={styles.tileSub}>Approved</Text>
            </View>

            <View style={[styles.overviewTile, { backgroundColor: DT.color.dangerBg }]}>
              <View style={styles.tileHeader}>
                <Text style={styles.tileLabel}>Absent</Text>
                <XCircle size={14} color={DT.color.danger} strokeWidth={2} />
              </View>
              <Text style={[styles.tileBig, { color: DT.color.danger }]}>2</Text>
              <Text style={styles.tileSub}>Unexcused</Text>
            </View>
          </ResponsiveGrid>

          {/* On tablet/desktop: Leave review + Transit log can sit cleanly */}
          <View style={[styles.mainLayout, isTabletOrDesktop && styles.desktopLayout]}>
            {/* ── Pending Leave Review Card ──────── */}
            {leaveStatus === 'pending' && (
              <View style={[styles.leaveReviewCard, isTabletOrDesktop && styles.desktopSideCard]}>
                <View style={styles.leaveCardHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.urgentRow}>
                      <Text style={styles.leaveReviewTitle}>Pending Leave Request</Text>
                      <View style={styles.reviewBadge}>
                        <Text style={styles.reviewBadgeText}>Requires Approval</Text>
                      </View>
                    </View>
                    <Text style={styles.leaveApplicant}>Ms. Anjali Deshmukh • PRT Hindi</Text>
                    <Text style={styles.leaveReason}>Casual Leave: 15 Oct – 17 Oct (Family function)</Text>
                  </View>
                </View>

                <View style={styles.leaveActionsRow}>
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={() => setLeaveStatus('approved')}
                    activeOpacity={0.7}
                  >
                    <Check size={15} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={styles.approveBtnText}>Approve Leave</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.rejectBtn}
                    onPress={() => setLeaveStatus('rejected')}
                    activeOpacity={0.7}
                  >
                    <X size={15} color={DT.color.danger} strokeWidth={2.2} />
                    <Text style={styles.rejectBtnText}>Decline</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* ── Transit Log Timeline ───────────── */}
            <View style={[styles.card, isTabletOrDesktop && { flex: 1 }]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Today's Gate Transit Log</Text>
                <TouchableOpacity style={styles.reconcileBtn} activeOpacity={0.7} onPress={loadPunches}>
                  <RotateCw size={13} color={DT.color.primary} strokeWidth={2} />
                  <Text style={styles.reconcileBtnText}>Refresh</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.punchesList}>
                {punches.map((punch, idx) => {
                  const isLate = punch.status === 'late';
                  return (
                    <View key={punch.id} style={[styles.punchRow, idx > 0 && styles.rowBorder]}>
                      <View style={styles.punchLeft}>
                        <View
                          style={[
                            styles.directionBadge,
                            punch.direction === 'IN'
                              ? { backgroundColor: DT.color.successBg }
                              : { backgroundColor: DT.color.primaryLight },
                          ]}
                        >
                          <Text
                            style={[
                              styles.directionText,
                              punch.direction === 'IN'
                                ? { color: DT.color.success }
                                : { color: DT.color.primary },
                            ]}
                          >
                            {punch.direction}
                          </Text>
                        </View>

                        <View style={styles.punchInfo}>
                          <Text style={styles.punchName}>{punch.name}</Text>
                          <Text style={styles.punchRole}>{punch.role} • {punch.terminal}</Text>
                        </View>
                      </View>

                      <View style={styles.punchRight}>
                        <Text style={styles.punchTimeText}>{punch.time}</Text>
                        {isLate ? (
                          <View style={styles.lateBadge}>
                            <Text style={styles.lateBadgeText}>Late</Text>
                          </View>
                        ) : (
                          <View style={styles.onTimeBadge}>
                            <Text style={styles.onTimeBadgeText}>On Time</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </ResponsiveContainer>
      </ScrollView>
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
  header: {
    marginBottom: DT.spacing.md,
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
  dateNavCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: DT.color.surface,
    padding: DT.spacing.sm,
    borderRadius: DT.radius.lg,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    marginBottom: DT.spacing.md,
    ...DT.shadow.sm,
  },
  dateArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: DT.color.surfaceDim,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateDisplayText: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  overviewGrid: {
    marginBottom: DT.spacing.md,
  },
  overviewTile: {
    padding: DT.spacing.sm,
    borderRadius: DT.radius.md,
  },
  mainLayout: {
    gap: DT.spacing.md,
  },
  desktopLayout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  desktopSideCard: {
    width: 360,
    marginBottom: 0,
  },
  tileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileLabel: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 11,
  },
  tileBig: {
    fontSize: 22,
    fontWeight: '800',
    marginVertical: 2,
  },
  tileSub: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 10,
  },
  leaveReviewCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.warning,
    marginBottom: DT.spacing.md,
    ...DT.shadow.sm,
  },
  leaveCardHeader: {
    marginBottom: DT.spacing.sm,
  },
  urgentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leaveReviewTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  reviewBadge: {
    backgroundColor: DT.color.warningBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
  },
  reviewBadgeText: {
    ...DT.font.labelSm,
    color: DT.color.warning,
    fontSize: 10,
    fontWeight: '700',
  },
  leaveApplicant: {
    ...DT.font.labelMd,
    color: DT.color.primary,
    marginTop: 4,
  },
  leaveReason: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  leaveActionsRow: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
    marginTop: DT.spacing.xs,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: DT.color.success,
    height: 38,
    borderRadius: DT.radius.md,
  },
  approveBtnText: {
    ...DT.font.labelSm,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  rejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: DT.color.dangerBg,
    paddingHorizontal: DT.spacing.md,
    height: 38,
    borderRadius: DT.radius.md,
  },
  rejectBtnText: {
    ...DT.font.labelSm,
    color: DT.color.danger,
    fontWeight: '700',
  },
  card: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    ...DT.shadow.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DT.spacing.sm,
  },
  cardTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  reconcileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: DT.radius.sm,
    backgroundColor: DT.color.surfaceDim,
  },
  reconcileBtnText: {
    ...DT.font.labelSm,
    color: DT.color.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  punchesList: {
    gap: DT.spacing.xs,
  },
  punchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  punchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  directionBadge: {
    width: 28,
    height: 28,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  directionText: {
    fontSize: 11,
    fontWeight: '800',
  },
  punchInfo: {
    flex: 1,
  },
  punchName: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '600',
  },
  punchRole: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  punchRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  punchTimeText: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
  lateBadge: {
    backgroundColor: DT.color.warningBg,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: DT.radius.xs,
  },
  lateBadgeText: {
    color: DT.color.warning,
    fontSize: 9,
    fontWeight: '700',
  },
  onTimeBadge: {
    backgroundColor: DT.color.successBg,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: DT.radius.xs,
  },
  onTimeBadgeText: {
    color: DT.color.success,
    fontSize: 9,
    fontWeight: '700',
  },
});
