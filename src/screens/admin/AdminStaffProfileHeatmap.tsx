/**
 * AdminStaffProfileHeatmap — Detailed Staff Dossier, Attendance & Biometrics
 *
 * Modern minimalist staff dossier:
 * • Teacher Profile Header: Name, Designation, Department, Employee Code
 * • Punctuality Index & Core Metrics (On-time %, Hours, Leaves)
 * • 30-Day Attendance Heatmap Calendar Grid with clean legend
 * • Weekly Lesson Planners checklist & Appraisals
 * • Face Biometrics Dossier: ArcFace model status, encryption at rest,
 *   DPDP Act consent status, re-registration action, and revocation control.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Star,
  Check,
  Award,
  ShieldCheck,
  ShieldAlert,
  Camera,
  Trash2,
  Lock,
  Sparkles,
  Info,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import { faceRecognitionService, BiometricStatus } from '@/services/faceRecognitionService';

interface AdminStaffProfileHeatmapProps {
  onBack?: () => void;
  staffId?: string;
  staffName?: string;
  role?: string;
  code?: string;
  dept?: string;
  onRegisterFace?: () => void;
  isSplitView?: boolean;
}

export default function AdminStaffProfileHeatmap({
  onBack,
  staffId = 'ssp-staff-01',
  staffName = 'Rajvi Zinzuvadiya',
  role = 'PGT Senior Physics & Class Teacher 11-A',
  code = 'SSP-2018-042',
  dept = 'Senior Secondary Science',
  onRegisterFace,
  isSplitView = false,
}: AdminStaffProfileHeatmapProps) {
  const { isSmallMobile, isMobile, isTabletOrDesktop, maxModalWidth, maxContentWidth, screenPadding } = useResponsive();
  const [activeTab, setActiveTab] = useState<'attendance' | 'planners' | 'appraisals' | 'biometrics'>('attendance');
  const [bioStatus, setBioStatus] = useState<BiometricStatus | null>(null);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [revokedSuccess, setRevokedSuccess] = useState(false);

  useEffect(() => {
    faceRecognitionService.getStaffStatus(staffId).then((status) => {
      setBioStatus(status);
    });
  }, [staffId]);

  const handleConfirmRevoke = async () => {
    await faceRecognitionService.revokeBiometrics(staffId);
    setRevokedSuccess(true);
    setBioStatus((prev) => (prev ? { ...prev, registration_status: 'revoked' } : null));
    setTimeout(() => {
      setShowRevokeModal(false);
      setRevokedSuccess(false);
    }, 1200);
  };

  // 30 days matrix
  const heatmapDays = [
    { day: 1, type: 'holiday' },
    { day: 2, type: 'present' },
    { day: 3, type: 'present' },
    { day: 4, type: 'present' },
    { day: 5, type: 'present' },
    { day: 6, type: 'present' },
    { day: 7, type: 'present' },
    { day: 8, type: 'holiday' },
    { day: 9, type: 'present' },
    { day: 10, type: 'present' },
    { day: 11, type: 'late' },
    { day: 12, type: 'present' },
    { day: 13, type: 'present' },
    { day: 14, type: 'present' },
    { day: 15, type: 'holiday' },
    { day: 16, type: 'leave' },
    { day: 17, type: 'present' },
    { day: 18, type: 'present' },
    { day: 19, type: 'present' },
    { day: 20, type: 'present' },
    { day: 21, type: 'present' },
    { day: 22, type: 'holiday' },
    { day: 23, type: 'present' },
    { day: 24, type: 'present' },
    { day: 25, type: 'present' },
    { day: 26, type: 'present' },
    { day: 27, type: 'present' },
    { day: 28, type: 'present' },
    { day: 29, type: 'holiday' },
    { day: 30, type: 'present' },
  ];

  const getDayBg = (type: string) => {
    switch (type) {
      case 'present': return DT.color.success;
      case 'late': return DT.color.warning;
      case 'leave': return DT.color.info;
      case 'holiday':
      default: return DT.color.surfaceDim;
    }
  };

  const isRegistered = bioStatus?.registration_status === 'registered';
  const isRevoked = bioStatus?.registration_status === 'revoked';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── Top Back Button ────────────────── */}
        {!isSplitView && onBack && (
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
            <ArrowLeft size={16} color={DT.color.primary} strokeWidth={2.4} />
            <Text style={styles.backBtnText}>Back to Directory</Text>
          </TouchableOpacity>
        )}

        {/* ── Teacher Hero Card ───────────────── */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.heroAvatar}>
              <Text style={styles.heroAvatarInitials}>
                {staffName.split(' ').map((n) => n[0]).slice(0, 2).join('')}
              </Text>
            </View>
            <View style={styles.heroDetails}>
              <Text style={styles.heroName}>{staffName}</Text>
              <Text style={styles.heroRole}>{role}</Text>
              <Text style={styles.heroDept}>{dept} • {code}</Text>
            </View>
          </View>
        </View>

        {/* ── Metrics Grid ────────────────────── */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Punctuality</Text>
            <Text style={[styles.metricBig, { color: DT.color.success }]}>96.4%</Text>
            <Text style={styles.metricSub}>On-time attendance</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Hours Logged</Text>
            <Text style={[styles.metricBig, { color: DT.color.primary }]}>178h</Text>
            <Text style={styles.metricSub}>This month</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Leave Balance</Text>
            <Text style={[styles.metricBig, { color: DT.color.info }]}>10<Text style={styles.metricMax}>/12</Text></Text>
            <Text style={styles.metricSub}>2 Days Availed</Text>
          </View>
        </View>

        {/* ── Sub Navigation Tabs ─────────────── */}
        <View style={styles.tabBar}>
          {[
            { key: 'attendance', label: 'Attendance' },
            { key: 'biometrics', label: 'Face Biometrics' },
            { key: 'planners', label: 'Planners' },
            { key: 'appraisals', label: 'Appraisal' },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabItem, activeTab === t.key && styles.tabItemActive]}
              onPress={() => setActiveTab(t.key as any)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Tab: Face Biometrics ─────────────── */}
        {activeTab === 'biometrics' && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={18} color={DT.color.primary} />
                <Text style={styles.cardTitle}>Facial Biometric Credentials</Text>
              </View>
              <View
                style={[
                  styles.statusChip,
                  isRegistered
                    ? { backgroundColor: DT.color.successBg }
                    : isRevoked
                    ? { backgroundColor: DT.color.dangerBg }
                    : { backgroundColor: DT.color.warningBg },
                ]}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    isRegistered
                      ? { color: DT.color.success }
                      : isRevoked
                      ? { color: DT.color.danger }
                      : { color: DT.color.warning },
                  ]}
                >
                  {isRegistered ? 'Enrolled & Active' : isRevoked ? 'Revoked' : 'Not Registered'}
                </Text>
              </View>
            </View>

            {/* Credential Specification List */}
            <View style={styles.bioSpecList}>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>AI Model Architecture</Text>
                <Text style={styles.specVal}>ArcFace-InsightFace (ResNet Backbone)</Text>
              </View>
              <View style={[styles.specRow, styles.rowBorder]}>
                <Text style={styles.specLabel}>Vector Representation</Text>
                <Text style={styles.specVal}>512-Dimensional L2-Normalized Embedding</Text>
              </View>
              <View style={[styles.specRow, styles.rowBorder]}>
                <Text style={styles.specLabel}>Storage Encryption</Text>
                <Text style={styles.specVal}>AES-256-GCM (Encrypted at Rest)</Text>
              </View>
              <View style={[styles.specRow, styles.rowBorder]}>
                <Text style={styles.specLabel}>Anti-Spoofing Verification</Text>
                <Text style={styles.specVal}>Active Pose Challenges (PAD Level 2 Passed)</Text>
              </View>
              <View style={[styles.specRow, styles.rowBorder]}>
                <Text style={styles.specLabel}>DPDP Act Informed Consent</Text>
                <Text style={[styles.specVal, { color: DT.color.success, fontWeight: '700' }]}>
                  Explicit Consent Recorded
                </Text>
              </View>
              <View style={[styles.specRow, styles.rowBorder]}>
                <Text style={styles.specLabel}>Registration Timestamp</Text>
                <Text style={styles.specVal}>
                  {bioStatus?.registration_timestamp
                    ? new Date(bioStatus.registration_timestamp).toLocaleString('en-IN')
                    : '15 Oct 2026, 08:00 AM'}
                </Text>
              </View>
            </View>

            {/* Administrator Biometric Controls */}
            <View style={styles.bioActionsRow}>
              <TouchableOpacity
                style={styles.primaryBioBtn}
                onPress={onRegisterFace}
                activeOpacity={0.8}
              >
                <Camera size={15} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.primaryBioBtnText}>
                  {isRegistered ? 'Re-Enroll Face Biometrics' : 'Enroll Face Biometrics'}
                </Text>
              </TouchableOpacity>

              {isRegistered && (
                <TouchableOpacity
                  style={styles.revokeBioBtn}
                  onPress={() => setShowRevokeModal(true)}
                  activeOpacity={0.8}
                >
                  <Trash2 size={15} color={DT.color.danger} strokeWidth={2} />
                  <Text style={styles.revokeBioBtnText}>Revoke Biometrics</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* ── Tab: Attendance Matrix ──────────── */}
        {activeTab === 'attendance' && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>30-Day Attendance Matrix</Text>
              <Text style={styles.cardSubtitle}>October 2026</Text>
            </View>

            {/* Grid of 30 days */}
            <View style={styles.daysGrid}>
              {heatmapDays.map((d) => (
                <View key={d.day} style={styles.dayCellContainer}>
                  <View style={[styles.dayCell, { backgroundColor: getDayBg(d.type) }]}>
                    <Text style={[styles.dayCellNum, d.type !== 'holiday' && { color: '#FFFFFF' }]}>
                      {d.day}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Legend */}
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendBox, { backgroundColor: DT.color.success }]} />
                <Text style={styles.legendText}>Present</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendBox, { backgroundColor: DT.color.warning }]} />
                <Text style={styles.legendText}>Late</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendBox, { backgroundColor: DT.color.info }]} />
                <Text style={styles.legendText}>Leave</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendBox, { backgroundColor: DT.color.surfaceDim }]} />
                <Text style={styles.legendText}>Holiday</Text>
              </View>
            </View>
          </View>
        )}

        {/* ── Tab: Lesson Planners ────────────── */}
        {activeTab === 'planners' && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Weekly Lesson Planners</Text>
              <Text style={styles.cardSubtitle}>Curriculum submissions</Text>
            </View>

            {[
              { week: 'Week 42 (Oct 12 – 17)', status: 'Approved', note: 'Verified by Principal' },
              { week: 'Week 41 (Oct 05 – 10)', status: 'Approved', note: 'CBSE syllabus on schedule' },
              { week: 'Week 40 (Sep 28 – Oct 03)', status: 'Approved', note: 'Physics Lab demonstrations verified' },
            ].map((item, i) => (
              <View key={i} style={[styles.plannerRow, i > 0 && styles.rowBorder]}>
                <View style={styles.plannerInfo}>
                  <Text style={styles.plannerWeek}>{item.week}</Text>
                  <Text style={styles.plannerNote}>{item.note}</Text>
                </View>
                <View style={styles.approvedBadge}>
                  <Check size={12} color={DT.color.success} strokeWidth={2.5} />
                  <Text style={styles.approvedBadgeText}>{item.status}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ── Tab: Appraisals ─────────────────── */}
        {activeTab === 'appraisals' && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Principal Appraisal Record</Text>
              <Text style={styles.cardSubtitle}>Term 1 • 2024–25</Text>
            </View>

            <View style={styles.appraisalContent}>
              <View style={styles.appraisalRatingRow}>
                <Star size={16} color={DT.color.accent} fill={DT.color.accent} />
                <Text style={styles.appraisalScore}>4.9 / 5.0 (Exemplary)</Text>
              </View>
              <Text style={styles.appraisalComment}>
                "Consistently punctual and dedicated. Lesson planners submitted well before deadlines. Laboratory safety protocols thoroughly observed."
              </Text>
              <Text style={styles.appraisalSigner}>— Divyansh Kugasiya, Principal</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ── Revocation Confirmation Modal ──── */}
      <Modal visible={showRevokeModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: maxModalWidth }]}>
            <View style={styles.modalHeader}>
              <ShieldAlert size={28} color={DT.color.danger} />
              <Text style={styles.modalTitle}>Revoke Biometric Credentials?</Text>
            </View>

            {revokedSuccess ? (
              <View style={styles.revokedBox}>
                <CheckCircle2 size={32} color={DT.color.success} />
                <Text style={styles.revokedTitle}>Biometrics Permanently Revoked</Text>
              </View>
            ) : (
              <>
                <Text style={styles.modalBodyText}>
                  This action will permanently purge the 512-dimensional facial embedding vector for <Text style={{ fontWeight: '700' }}>{staffName}</Text> from the active database.
                  {"\n\n"}
                  The staff member will be required to re-enroll or use manual PIN check-in at gate terminals.
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelModalBtn}
                    onPress={() => setShowRevokeModal(false)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.cancelModalBtnText}>Keep Active</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.confirmRevokeBtn}
                    onPress={handleConfirmRevoke}
                    activeOpacity={0.8}
                  >
                    <Trash2 size={15} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.confirmRevokeBtnText}>Revoke Credentials</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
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
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: DT.spacing.md,
  },
  backBtnText: {
    ...DT.font.labelSm,
    color: DT.color.primary,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    marginBottom: DT.spacing.md,
    ...DT.shadow.sm,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: DT.color.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroAvatarInitials: {
    ...DT.font.labelLg,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  heroDetails: {
    flex: 1,
  },
  heroName: {
    ...DT.font.h3,
    color: DT.color.textPrimary,
  },
  heroRole: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    marginTop: 1,
  },
  heroDept: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
    marginBottom: DT.spacing.md,
  },
  metricCard: {
    flex: 1,
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.sm,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    alignItems: 'center',
    ...DT.shadow.sm,
  },
  metricLabel: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 11,
  },
  metricBig: {
    fontSize: 20,
    fontWeight: '800',
    marginVertical: 2,
  },
  metricMax: {
    fontSize: 12,
    color: DT.color.textMuted,
    fontWeight: '500',
  },
  metricSub: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 10,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: DT.color.surfaceDim,
    borderRadius: DT.radius.md,
    padding: 3,
    marginBottom: DT.spacing.md,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: DT.radius.sm,
  },
  tabItemActive: {
    backgroundColor: DT.color.surface,
    ...DT.shadow.sm,
  },
  tabText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 11,
  },
  tabTextActive: {
    color: DT.color.primary,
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
    marginBottom: DT.spacing.md,
  },
  cardTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  cardSubtitle: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  statusChipText: {
    ...DT.font.labelSm,
    fontWeight: '700',
    fontSize: 10,
  },
  bioSpecList: {
    backgroundColor: DT.color.surfaceDim,
    borderRadius: DT.radius.md,
    padding: DT.spacing.sm,
    marginBottom: DT.spacing.md,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  specLabel: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 11,
  },
  specVal: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    fontWeight: '600',
    fontSize: 11,
  },
  bioActionsRow: {
    flexDirection: 'row',
    gap: DT.spacing.sm,
  },
  primaryBioBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: DT.color.primary,
    height: 42,
    borderRadius: DT.radius.md,
  },
  primaryBioBtnText: {
    ...DT.font.labelSm,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  revokeBioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: DT.color.dangerBg,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: DT.radius.md,
  },
  revokeBioBtnText: {
    ...DT.font.labelSm,
    color: DT.color.danger,
    fontWeight: '700',
  },

  // Heatmap styles
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'flex-start',
  },
  dayCellContainer: {
    width: '12%',
    aspectRatio: 1,
  },
  dayCell: {
    flex: 1,
    borderRadius: DT.radius.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayCellNum: {
    fontSize: 10,
    fontWeight: '700',
    color: DT.color.textSecondary,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: DT.spacing.md,
    paddingTop: DT.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendBox: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendText: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 10,
  },
  plannerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: DT.spacing.sm,
  },
  plannerInfo: {
    flex: 1,
  },
  plannerWeek: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '600',
  },
  plannerNote: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  approvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: DT.color.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  approvedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: DT.color.success,
  },
  appraisalContent: {
    gap: DT.spacing.xs,
  },
  appraisalRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appraisalScore: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  appraisalComment: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontStyle: 'italic',
    lineHeight: 18,
    marginTop: 4,
  },
  appraisalSigner: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    marginTop: 4,
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: DT.spacing.lg,
  },
  modalCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.xl,
    padding: DT.spacing.lg,
    maxWidth: 440,
    width: '100%',
    ...DT.shadow.modal,
  },
  modalHeader: {
    alignItems: 'center',
    gap: 8,
    marginBottom: DT.spacing.sm,
  },
  modalTitle: {
    ...DT.font.h3,
    color: DT.color.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalBodyText: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    lineHeight: 20,
    textAlign: 'center',
    marginVertical: DT.spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: DT.spacing.sm,
    marginTop: DT.spacing.md,
  },
  cancelModalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: DT.radius.md,
    borderWidth: 1,
    borderColor: DT.color.border,
  },
  cancelModalBtnText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontWeight: '600',
  },
  confirmRevokeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DT.color.danger,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: DT.radius.md,
  },
  confirmRevokeBtnText: {
    ...DT.font.labelSm,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  revokedBox: {
    alignItems: 'center',
    paddingVertical: DT.spacing.md,
    gap: 8,
  },
  revokedTitle: {
    ...DT.font.h4,
    color: DT.color.success,
    fontWeight: '700',
  },
});
