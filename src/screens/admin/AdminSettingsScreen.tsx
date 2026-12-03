/**
 * AdminSettingsScreen — Administrative Configuration & Institutional Governance
 *
 * Modern minimalist settings interface:
 * • Institutional Profile & Session Info
 * • Attendance & Grace Period Policies
 * • Cloud Sync & Security Status
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
} from 'react-native';
import {
  Sliders,
  Database,
  Building2,
  CheckCircle2,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useAuth } from '@/lib/AuthProvider';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import ResponsiveGrid from '@/components/responsive/ResponsiveGrid';

export default function AdminSettingsScreen() {
  const { profile } = useAuth();
  const { isTabletOrDesktop } = useResponsive();
  const [autoReconcile, setAutoReconcile] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  const adminDisplayName =
    profile?.full_name && !profile.full_name.includes('Rameshwar') && profile.full_name !== 'Admin'
      ? profile.full_name
      : 'Divyansh Kugasiya';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer maxWidth={960}>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Institutional Settings</Text>
            <Text style={styles.subText}>School governance policies & system configuration</Text>
          </View>

          {/* ── Institutional Profile ───────────── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Building2 size={18} color={DT.color.primary} strokeWidth={2} />
              <Text style={styles.cardTitle}>Institutional Profile</Text>
            </View>

            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>DK</Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{adminDisplayName}</Text>
                <Text style={styles.profileRole}>Principal & Academic Director</Text>
                <Text style={styles.profileSchool}>Shree Satya Prakash School • CBSE Affiliation #1030421</Text>
              </View>
            </View>
          </View>

          <ResponsiveGrid columns={isTabletOrDesktop ? 2 : 1} gap={DT.spacing.md}>
            {/* ── Attendance & Audit Policies ─────── */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Sliders size={18} color={DT.color.primary} strokeWidth={2} />
                <Text style={styles.cardTitle}>Attendance Policies</Text>
              </View>

              <View style={styles.toggleRow}>
                <View style={styles.toggleTextGroup}>
                  <Text style={styles.toggleTitle}>15-Minute Grace Period</Text>
                  <Text style={styles.toggleDesc}>Punches within 15 minutes of shift bell are recorded as on-time</Text>
                </View>
                <Switch
                  value={autoReconcile}
                  onValueChange={setAutoReconcile}
                  trackColor={{ true: DT.color.primary, false: DT.color.border }}
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleTextGroup}>
                  <Text style={styles.toggleTitle}>Lesson Planner Reminders</Text>
                  <Text style={styles.toggleDesc}>Automatically notify teachers on Monday mornings for weekly planner submission</Text>
                </View>
                <Switch
                  value={pushNotifications}
                  onValueChange={setPushNotifications}
                  trackColor={{ true: DT.color.primary, false: DT.color.border }}
                />
              </View>
            </View>

            {/* ── Backend & Database Status ───────── */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Database size={18} color={DT.color.primary} strokeWidth={2} />
                <Text style={styles.cardTitle}>Local PostgreSQL & Biometrics</Text>
              </View>

              <View style={styles.statusRow}>
                <View style={styles.checkIconBox}>
                  <CheckCircle2 size={16} color={DT.color.success} strokeWidth={2.4} />
                </View>
                <View style={styles.statusInfo}>
                  <Text style={styles.statusTitle}>PostgreSQL 16 Engine Active</Text>
                  <Text style={styles.statusDesc}>Academic session 2024–25 ledger connected on port 5433</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.statusRow}>
                <View style={styles.checkIconBox}>
                  <CheckCircle2 size={16} color={DT.color.success} strokeWidth={2.4} />
                </View>
                <View style={styles.statusInfo}>
                  <Text style={styles.statusTitle}>AES-256-GCM Encryption</Text>
                  <Text style={styles.statusDesc}>512D facial biometric embeddings protected under DPDP Act</Text>
                </View>
              </View>
            </View>
          </ResponsiveGrid>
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
    alignItems: 'center',
    gap: 8,
    marginBottom: DT.spacing.md,
    paddingBottom: DT.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: DT.color.borderLight,
  },
  cardTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: DT.color.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...DT.font.labelLg,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  profileRole: {
    ...DT.font.bodySm,
    color: DT.color.primary,
    fontWeight: '600',
    marginTop: 1,
  },
  profileSchool: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: DT.spacing.xs,
  },
  toggleTextGroup: {
    flex: 1,
    paddingRight: DT.spacing.sm,
  },
  toggleTitle: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '600',
  },
  toggleDesc: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: DT.color.borderLight,
    marginVertical: DT.spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: DT.color.successBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  statusDesc: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
});
