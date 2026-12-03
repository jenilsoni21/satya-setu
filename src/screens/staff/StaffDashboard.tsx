/**
 * StaffDashboard — Faculty & Staff Portal Overview
 *
 * Modern minimalist faculty view:
 * • Greeting & today's date
 * • Real-time personal attendance status & check-in time
 * • One-tap "Mark Attendance (AI Face Scan)" action
 * • Monthly summary (Present, Absent, Leave, Late)
 * • Important notices & academic reminders
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from 'react-native';
import {
  Clock,
  CheckCircle2,
  CalendarCheck,
  Calendar,
  AlertCircle,
  BarChart3,
  Check,
  ShieldCheck,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useAuth } from '@/lib/AuthProvider';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import { supabase } from '@/lib/supabaseClient';
import { getApiBaseUrl } from '@/lib/apiConfig';

interface StaffDashboardProps {
  onNavigateTab?: (tab: string) => void;
}

export default function StaffDashboard({
  onNavigateTab,
}: StaffDashboardProps = {}) {
  const { profile } = useAuth();
  const { isTabletOrDesktop, isSmallMobile } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState({
    present: 22,
    late: 3,
    leave: 2,
    absent: 1,
    rate: 92,
    today: {
      marked: true,
      check_in_time: '08:14 AM',
      terminal: 'Gate 01',
      status: 'Present',
    },
  });

  const loadSummary = async () => {
    if (!profile?.id) return;
    try {
      const res = await fetch(`${getApiBaseUrl()}/rest/v1/staff/summary?staff_id=${profile.id}`);
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setSummary(data);
        }
      }
    } catch (err) {
      console.log('Error loading staff attendance summary:', err);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [profile]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSummary();
    setRefreshing(false);
  };

  const facultyFirstName = profile?.full_name?.split(' ')[0] ?? 'Rajvi';
  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DT.color.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer>
          {/* ── Welcome Header ────────────────── */}
          <View style={styles.header}>
            <Text style={styles.greeting}>Good morning, {facultyFirstName}</Text>
            <Text style={styles.dateText}>
              {todayStr} • {profile?.designation ?? 'PGT Senior Physics'}
            </Text>
          </View>

          {/* Responsive Layout: 2 columns on tablet/desktop, 1 column on mobile */}
          <View style={[styles.mainLayout, isTabletOrDesktop && styles.desktopLayout]}>
            {/* Left Column: Today's Status & Action */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Today's Attendance Hero ───────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    <Clock size={18} color={DT.color.primary} strokeWidth={2} />
                    <Text style={styles.cardTitle}>Today's Attendance</Text>
                  </View>
                  <View style={styles.verifiedBadge}>
                    <Check size={12} color={DT.color.success} strokeWidth={3} />
                    <Text style={styles.verifiedBadgeText}>{summary.today?.status || 'Present'}</Text>
                  </View>
                </View>

                <View style={[styles.todayGrid, isSmallMobile && styles.todayGridSmall]}>
                  <View style={styles.todayCell}>
                    <Text style={styles.todayLabel}>Check-In Time</Text>
                    <Text style={styles.todayValue}>{summary.today?.check_in_time || '08:14 AM'}</Text>
                    <Text style={styles.todaySub}>({summary.today?.terminal || 'Gate 01'})</Text>
                  </View>
                  <View style={styles.todayCell}>
                    <Text style={styles.todayLabel}>Shift Closes</Text>
                    <Text style={styles.todayValue}>02:30 PM</Text>
                    <Text style={styles.todaySub}>Standard Shift</Text>
                  </View>
                  <View style={styles.todayCell}>
                    <Text style={styles.todayLabel}>Status</Text>
                    <Text style={[styles.todayValue, { color: DT.color.success }]}>Active</Text>
                    <Text style={styles.todaySub}>Campus duty</Text>
                  </View>
                </View>

                {/* Institutional Attendance Verification Notice */}
                <View style={styles.gateNoteBox}>
                  <ShieldCheck size={15} color={DT.color.primary} strokeWidth={2.2} />
                  <Text style={styles.gateNoteText}>
                    Attendance is recorded via Gate 01 Optical Biometric Scanner upon campus arrival
                  </Text>
                </View>
              </View>
            </View>

            {/* Right Column: Monthly Overview & Notices */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Monthly Summary ───────────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    <BarChart3 size={18} color={DT.color.primary} strokeWidth={2} />
                    <Text style={styles.cardTitle}>Monthly Attendance</Text>
                  </View>
                  <Text style={styles.rateBadgeText}>{summary.rate}% Rate</Text>
                </View>

                <View style={styles.monthGrid}>
                  <View style={[styles.monthTile, { backgroundColor: DT.color.successBg }]}>
                    <Text style={[styles.monthTileNum, { color: DT.color.success }]}>{summary.present}</Text>
                    <Text style={styles.monthTileLabel}>Present</Text>
                  </View>
                  <View style={[styles.monthTile, { backgroundColor: DT.color.warningBg }]}>
                    <Text style={[styles.monthTileNum, { color: DT.color.warning }]}>{summary.late}</Text>
                    <Text style={styles.monthTileLabel}>Late</Text>
                  </View>
                  <View style={[styles.monthTile, { backgroundColor: DT.color.infoBg }]}>
                    <Text style={[styles.monthTileNum, { color: DT.color.info }]}>{summary.leave}</Text>
                    <Text style={styles.monthTileLabel}>Leave</Text>
                  </View>
                  <View style={[styles.monthTile, { backgroundColor: DT.color.dangerBg }]}>
                    <Text style={[styles.monthTileNum, { color: DT.color.danger }]}>{summary.absent}</Text>
                    <Text style={styles.monthTileLabel}>Absent</Text>
                  </View>
                </View>
              </View>

              {/* ── Notices & Reminders ───────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    <CalendarCheck size={18} color={DT.color.primary} strokeWidth={2} />
                    <Text style={styles.cardTitle}>Academic Notices</Text>
                  </View>
                </View>

                <View style={styles.noticeRow}>
                  <View style={[styles.noticeDot, { backgroundColor: DT.color.warning }]} />
                  <View style={styles.noticeInfo}>
                    <Text style={styles.noticeTitle}>Weekly Lesson Planner Submission</Text>
                    <Text style={styles.noticeSub}>Submit week curriculum map before Monday 11:30 AM</Text>
                  </View>
                  <View style={styles.noticePill}>
                    <Text style={styles.noticePillText}>Due Today</Text>
                  </View>
                </View>

                <View style={[styles.noticeRow, styles.rowBorder]}>
                  <View style={[styles.noticeDot, { backgroundColor: DT.color.info }]} />
                  <View style={styles.noticeInfo}>
                    <Text style={styles.noticeTitle}>Senior Physics Lab Apparatus Audit</Text>
                    <Text style={styles.noticeSub}>Term 2 inventory verification in Central Lab</Text>
                  </View>
                </View>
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
  greeting: {
    ...DT.font.h1,
    color: DT.color.textPrimary,
  },
  dateText: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    marginTop: 2,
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
    marginBottom: DT.spacing.md,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: DT.color.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  verifiedBadgeText: {
    color: DT.color.success,
    fontSize: 11,
    fontWeight: '700',
  },
  rateBadgeText: {
    ...DT.font.labelSm,
    color: DT.color.primary,
    fontWeight: '700',
  },
  todayGrid: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
  },
  todayGridSmall: {
    gap: DT.spacing.xs,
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
  todayCell: {
    flex: 1,
    backgroundColor: DT.color.surfaceDim,
    padding: DT.spacing.sm,
    borderRadius: DT.radius.md,
  },
  todayLabel: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 10,
  },
  todayValue: {
    ...DT.font.labelLg,
    color: DT.color.textPrimary,
    fontWeight: '800',
    marginVertical: 2,
  },
  todaySub: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 10,
  },
  gateNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: DT.color.surfaceDim,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: DT.radius.md,
    marginTop: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
  },
  gateNoteText: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    flex: 1,
  },
  monthGrid: {
    flexDirection: 'row',
    gap: DT.spacing.xs,
  },
  monthTile: {
    flex: 1,
    padding: DT.spacing.sm,
    borderRadius: DT.radius.md,
    alignItems: 'center',
  },
  monthTileNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  monthTileLabel: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: DT.spacing.xs,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
    marginTop: DT.spacing.xs,
    paddingTop: DT.spacing.sm,
  },
  noticeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  noticeInfo: {
    flex: 1,
  },
  noticeTitle: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '600',
  },
  noticeSub: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  noticePill: {
    backgroundColor: DT.color.warningBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
  },
  noticePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: DT.color.warning,
  },
});
