/**
 * StaffProfileScreen — Faculty Digital ID & Academic Credentials
 *
 * Modern minimalist digital faculty ID:
 * • Official Digital Faculty ID Card with school crest
 * • Academic credentials (CBSE ID, Department, Employee Code)
 * • Gate Transit status & Contact information
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import {
  User,
  ShieldCheck,
  Mail,
  Phone,
  Building2,
  Calendar,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useAuth } from '@/lib/AuthProvider';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';

export default function StaffProfileScreen() {
  const { profile } = useAuth();
  const { isTabletOrDesktop } = useResponsive();

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer maxWidth={960}>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Faculty Profile</Text>
            <Text style={styles.subText}>Digital identity card & academic credentials</Text>
          </View>

          {/* Responsive Layout: 2 columns on tablet/desktop, 1 column on mobile */}
          <View style={[styles.mainLayout, isTabletOrDesktop && styles.desktopLayout]}>
            {/* Left Column: Digital ID Card */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Digital ID Card ────────────────── */}
              <View style={styles.idCard}>
                <View style={styles.idCardHeader}>
                  <Image
                    source={require('../../../assets/images/logo.png')}
                    style={styles.idLogo}
                    resizeMode="contain"
                  />
                  <View style={styles.idHeaderTitles}>
                    <Text style={styles.idSchoolName}>SHREE SATYA PRAKASH SCHOOL</Text>
                    <Text style={styles.idSuiteName}>FACULTY IDENTITY CARD • 2024–25</Text>
                  </View>
                  <View style={styles.activePill}>
                    <Text style={styles.activePillText}>ACTIVE</Text>
                  </View>
                </View>

                <View style={styles.idCardBody}>
                  <View style={styles.avatarBox}>
                    <Text style={styles.avatarText}>
                      {profile?.full_name?.charAt(0)?.toUpperCase() ?? 'R'}
                    </Text>
                  </View>

                  <View style={styles.idDetails}>
                    <Text style={styles.idTeacherName}>{profile?.full_name ?? 'Rajvi Zinzuvadiya'}</Text>
                    <Text style={styles.idDesignation}>{profile?.designation ?? 'PGT Senior Physics'}</Text>
                    <Text style={styles.idDepartment}>{profile?.department ?? 'Senior Secondary Science'}</Text>

                    <View style={styles.empCodeBadge}>
                      <Text style={styles.empCodeVal}>{profile?.employee_code ?? 'SSP-2018-042'}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.idCardFooter}>
                  <View style={styles.idFooterCell}>
                    <Text style={styles.footerCellLabel}>CBSE ID</Text>
                    <Text style={styles.footerCellVal}>#CBSE-40892</Text>
                  </View>
                  <View style={styles.idFooterCell}>
                    <Text style={styles.footerCellLabel}>BLOOD GROUP</Text>
                    <Text style={styles.footerCellVal}>O+ Positive</Text>
                  </View>
                  <View style={styles.idFooterCell}>
                    <Text style={styles.footerCellLabel}>JOINED</Text>
                    <Text style={styles.footerCellVal}>Jul 2019</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Right Column: Gate Clearance & Contact */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Gate Verification Status ───────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <ShieldCheck size={18} color={DT.color.primary} strokeWidth={2} />
                  <Text style={styles.cardTitle}>Campus Gate Access</Text>
                </View>

                <View style={styles.statusRow}>
                  <View style={styles.checkIconBox}>
                    <ShieldCheck size={16} color={DT.color.success} strokeWidth={2.4} />
                  </View>
                  <View style={styles.statusInfo}>
                    <Text style={styles.statusTitle}>Gate Terminal Clearance Active</Text>
                    <Text style={styles.statusDesc}>Main Gate & Staff Vestibule Authorized</Text>
                  </View>
                </View>
              </View>

              {/* ── Contact Details ────────────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <User size={18} color={DT.color.primary} strokeWidth={2} />
                  <Text style={styles.cardTitle}>Institutional Contact</Text>
                </View>

                <View style={styles.contactItem}>
                  <Mail size={16} color={DT.color.textMuted} />
                  <Text style={styles.contactText}>{profile?.email ?? 'rajvi.physics@satyaprakash.edu'}</Text>
                </View>
                <View style={styles.contactItem}>
                  <Phone size={16} color={DT.color.textMuted} />
                  <Text style={styles.contactText}>{profile?.phone ?? '+91 98765 43210'}</Text>
                </View>
                <View style={styles.contactItem}>
                  <Building2 size={16} color={DT.color.textMuted} />
                  <Text style={styles.contactText}>Senior Secondary Science Wing • Staff Room 202</Text>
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
  sectionTitle: {
    ...DT.font.h2,
    color: DT.color.textPrimary,
  },
  subText: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    marginTop: 1,
  },
  idCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.xl,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    marginBottom: DT.spacing.md,
    ...DT.shadow.sm,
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
  idCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: DT.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: DT.color.borderLight,
    gap: 10,
  },
  idLogo: {
    width: 36,
    height: 36,
  },
  idHeaderTitles: {
    flex: 1,
  },
  idSchoolName: {
    fontSize: 10,
    fontWeight: '800',
    color: DT.color.primary,
    letterSpacing: 0.8,
  },
  idSuiteName: {
    fontSize: 9,
    color: DT.color.textMuted,
    marginTop: 1,
  },
  activePill: {
    backgroundColor: DT.color.successBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
  },
  activePillText: {
    fontSize: 9,
    fontWeight: '800',
    color: DT.color.success,
  },
  idCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: DT.spacing.md,
    gap: 12,
  },
  avatarBox: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: DT.color.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...DT.font.h1,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  idDetails: {
    flex: 1,
  },
  idTeacherName: {
    ...DT.font.h3,
    color: DT.color.textPrimary,
  },
  idDesignation: {
    ...DT.font.bodySm,
    color: DT.color.primary,
    fontWeight: '600',
    marginTop: 1,
  },
  idDepartment: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  empCodeBadge: {
    backgroundColor: DT.color.surfaceDim,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  empCodeVal: {
    fontSize: 11,
    fontWeight: '700',
    color: DT.color.textPrimary,
  },
  idCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: DT.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  idFooterCell: {
    flex: 1,
    alignItems: 'center',
  },
  footerCellLabel: {
    fontSize: 9,
    color: DT.color.textMuted,
    fontWeight: '600',
  },
  footerCellVal: {
    fontSize: 11,
    fontWeight: '700',
    color: DT.color.textPrimary,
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
    fontWeight: '600',
  },
  statusDesc: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  contactText: {
    ...DT.font.bodySm,
    color: DT.color.textPrimary,
  },
});
