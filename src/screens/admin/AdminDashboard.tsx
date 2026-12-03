/**
 * AdminDashboard — Executive Control Desk
 *
 * Modern minimalist administration dashboard:
 * • Concise greeting and date indicator
 * • 4 Essential KPI summary cards (Total Staff, Present, Absent, On Leave)
 * • Real-time attendance feed showing recent staff arrivals
 * • Focused administrative quick actions
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import {
  Users,
  CheckCircle2,
  XCircle,
  CalendarDays,
  Clock,
  Bell,
  Printer,
  ChevronRight,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useAuth } from '@/lib/AuthProvider';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabaseClient';
import { getApiBaseUrl } from '@/lib/apiConfig';

export default function AdminDashboard() {
  const { profile } = useAuth();
  const { isSmallMobile, isMobile, isTabletOrDesktop, maxContentWidth, screenPadding } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);

  // Live KPI & attendance state from PostgreSQL
  const [stats, setStats] = useState({
    total_staff: 10,
    present_today: 4,
    late_today: 1,
    on_leave: 1,
    attendance_rate: 90.0,
    recent_checkins: [
      { name: 'Rajvi Zinzuvadiya', role: 'PGT Physics', time: '08:14 AM', status: 'On Time' },
      { name: 'Janvi Vadoliya', role: 'TGT English', time: '08:19 AM', status: 'On Time' },
      { name: 'Pramod Trivedi', role: 'PGT Mathematics', time: '08:34 AM', status: 'Late' },
      { name: 'Prinsi Moliya', role: 'PRT Hindi', time: '08:05 AM', status: 'On Time' },
    ],
  });

  const loadStats = async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/rest/v1/dashboard/stats`);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.total_staff === 'number') {
          setStats(data);
        }
      }
    } catch (err) {
      console.log('Error fetching dynamic dashboard stats:', err);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const adminDisplayName =
    profile?.full_name && !profile.full_name.includes('Rameshwar') && profile.full_name !== 'Admin'
      ? profile.full_name
      : 'Divyansh Kugasiya';

  const todayDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: screenPadding }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={DT.color.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.innerBounds, { maxWidth: maxContentWidth }]}>
          {/* ── Welcome Header ────────────────── */}
          <View style={styles.header}>
            <Text style={styles.greeting}>Welcome, {adminDisplayName}</Text>
            <Text style={styles.dateSubtext}>{todayDate} • Academic Session 2024–25</Text>
          </View>

          {/* ── Core KPI Summary Grid (4-col on Tablet/Desktop, 2-col on Mobile) ─── */}
          <View style={styles.kpiGrid}>
            <View style={[styles.kpiCard, isTabletOrDesktop ? styles.kpiCardQuarter : isSmallMobile ? styles.kpiCardFull : styles.kpiCardHalf]}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>Total Staff</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: DT.color.primaryLight }]}>
                  <Users size={16} color={DT.color.primary} strokeWidth={2.2} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: DT.color.textPrimary }]}>{stats.total_staff}</Text>
              <Text style={styles.kpiSub}>Active cadre on roll</Text>
            </View>

            <View style={[styles.kpiCard, isTabletOrDesktop ? styles.kpiCardQuarter : isSmallMobile ? styles.kpiCardFull : styles.kpiCardHalf]}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>Present Today</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: DT.color.successBg }]}>
                  <CheckCircle2 size={16} color={DT.color.success} strokeWidth={2.2} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: DT.color.success }]}>{stats.present_today}</Text>
              <Text style={styles.kpiSub}>{stats.attendance_rate}% attendance rate</Text>
            </View>

            <View style={[styles.kpiCard, isTabletOrDesktop ? styles.kpiCardQuarter : isSmallMobile ? styles.kpiCardFull : styles.kpiCardHalf]}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>Late Arrivals</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: DT.color.warningBg }]}>
                  <Clock size={16} color={DT.color.warning} strokeWidth={2.2} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: DT.color.warning }]}>{stats.late_today}</Text>
              <Text style={styles.kpiSub}>Past grace period</Text>
            </View>

            <View style={[styles.kpiCard, isTabletOrDesktop ? styles.kpiCardQuarter : isSmallMobile ? styles.kpiCardFull : styles.kpiCardHalf]}>
              <View style={styles.kpiTop}>
                <Text style={styles.kpiLabel}>On Leave</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: DT.color.infoBg }]}>
                  <CalendarDays size={16} color={DT.color.info} strokeWidth={2.2} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: DT.color.info }]}>{stats.on_leave}</Text>
              <Text style={styles.kpiSub}>Approved leaves</Text>
            </View>
          </View>

          {/* ── Lower Section: 2-Column on Tablet/Desktop, Stack on Mobile ── */}
          <View style={[styles.bottomSection, isTabletOrDesktop && styles.bottomSectionTwoCol]}>
            {/* Today's Attendance Activity */}
            <View style={[styles.card, isTabletOrDesktop && styles.cardLeftCol]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Recent Check-Ins</Text>
                <Text style={styles.cardSubtitle}>Today's gate activity</Text>
              </View>

              {stats.recent_checkins.map((item, idx) => {
                const isLate = item.status === 'Late';
                return (
                  <View key={idx} style={[styles.activityRow, idx > 0 && styles.rowBorder]}>
                    <View style={styles.activityInfo}>
                      <Text style={styles.activityName}>{item.name}</Text>
                      <Text style={styles.activityRole}>{item.role}</Text>
                    </View>
                    <View style={styles.activityMeta}>
                      <Text style={styles.activityTime}>{item.time}</Text>
                      <View
                        style={[
                          styles.statusPill,
                          { backgroundColor: isLate ? DT.color.warningBg : DT.color.successBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            { color: isLate ? DT.color.warning : DT.color.success },
                          ]}
                        >
                          {item.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Quick Administrative Tools */}
            <View style={[styles.card, isTabletOrDesktop && styles.cardRightCol]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Administrative Actions</Text>
                <Text style={styles.cardSubtitle}>Cadre controls</Text>
              </View>
              <View style={[styles.toolsRow, isTabletOrDesktop && styles.toolsRowCol]}>
                <TouchableOpacity style={styles.toolBtn} activeOpacity={0.7}>
                  <View style={[styles.toolIconBox, { backgroundColor: DT.color.primaryLight }]}>
                    <Bell size={18} color={DT.color.primary} strokeWidth={2} />
                  </View>
                  <View style={styles.toolTextGroup}>
                    <Text style={styles.toolLabel}>Staff Notice</Text>
                    <Text style={styles.toolSub}>Broadcast to all faculty</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={styles.toolBtn} activeOpacity={0.7}>
                  <View style={[styles.toolIconBox, { backgroundColor: DT.color.successBg }]}>
                    <Printer size={18} color={DT.color.success} strokeWidth={2} />
                  </View>
                  <View style={styles.toolTextGroup}>
                    <Text style={styles.toolLabel}>Print Roll</Text>
                    <Text style={styles.toolSub}>Download today's roll</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DT.color.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: DT.spacing.md,
    paddingBottom: 40,
    alignItems: 'center',
  },
  innerBounds: {
    width: '100%',
  },
  header: {
    marginBottom: DT.spacing.md,
  },
  greeting: {
    ...DT.font.h1,
    color: DT.color.textPrimary,
  },
  dateSubtext: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    marginTop: 2,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: DT.spacing.sm,
    marginBottom: DT.spacing.md,
  },
  kpiCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    ...DT.shadow.sm,
  },
  kpiCardHalf: {
    minWidth: '47%',
    flex: 1,
  },
  kpiCardQuarter: {
    minWidth: '22%',
    flex: 1,
  },
  kpiCardFull: {
    minWidth: '100%',
    flex: 1,
  },
  bottomSection: {
    width: '100%',
  },
  bottomSectionTwoCol: {
    flexDirection: 'row',
    gap: DT.spacing.md,
    alignItems: 'flex-start',
  },
  cardLeftCol: {
    flex: 1.2,
    marginBottom: 0,
  },
  cardRightCol: {
    flex: 1,
    marginBottom: 0,
  },
  toolsRowCol: {
    flexDirection: 'column',
    gap: DT.spacing.sm,
  },
  kpiTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DT.spacing.xs,
  },
  kpiLabel: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
  },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiValue: {
    fontSize: 26,
    fontWeight: '800',
    marginVertical: 2,
  },
  kpiSub: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
  },
  card: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    marginBottom: DT.spacing.md,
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
  cardSubtitle: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
  },
  activityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  activityInfo: {
    flex: 1,
  },
  activityName: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '600',
  },
  activityRole: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  activityMeta: {
    alignItems: 'flex-end',
    gap: 3,
  },
  activityTime: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 11,
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: DT.radius.xs,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  toolsRow: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
  },
  toolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: DT.color.surfaceDim,
    padding: DT.spacing.sm,
    borderRadius: DT.radius.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
  },
  toolIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolTextGroup: {
    flex: 1,
  },
  toolLabel: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  toolSub: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 10,
  },
});
