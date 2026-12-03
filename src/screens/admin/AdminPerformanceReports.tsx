/**
 * AdminPerformanceReports — Faculty Performance & Appraisal Hub
 *
 * Modern minimalist teacher appraisal system:
 * • Wing filter tabs (All, Senior Secondary, Middle Wing, Primary Wing)
 * • Instant search by teacher name or subject
 * • Clear appraisal cards with composite ratings
 * • Interactive criteria verification checklist & 1-click Countersign workflow
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import {
  Star,
  CheckCircle2,
  Circle,
  ArrowLeft,
  Search,
  Check,
  Calendar,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import ResponsiveGrid from '@/components/responsive/ResponsiveGrid';

export interface EvaluationCriterion {
  id: string;
  category: 'Punctuality' | 'Work Quality' | 'Parent Relations' | 'Discipline';
  title: string;
  description: string;
  checked: boolean;
}

export interface TeacherAppraisalReport {
  id: string;
  teacherName: string;
  empCode: string;
  subject: string;
  wing: 'Senior Secondary' | 'Middle Wing' | 'Primary Wing';
  avatarInitials: string;
  avatarBg: string;
  overallScore: number;
  status: 'pending_signature' | 'approved';
  period: string;
  criteria: EvaluationCriterion[];
}

const INITIAL_REPORTS: TeacherAppraisalReport[] = [
  {
    id: 'rep-rajvi',
    teacherName: 'Rajvi Zinzuvadiya',
    empCode: 'SSP-2018-042',
    subject: 'PGT Physics',
    wing: 'Senior Secondary',
    avatarInitials: 'RZ',
    avatarBg: '#0284C7',
    overallScore: 4.8,
    status: 'approved',
    period: 'Week 42 (Oct 2026)',
    criteria: [
      { id: 'c1', category: 'Punctuality', title: 'Punctual at lecture commencement', description: 'Reaches classroom within 2 minutes of the bell.', checked: true },
      { id: 'c2', category: 'Work Quality', title: 'Weekly lesson planner submitted', description: 'Submitted comprehensive syllabus lesson map on time.', checked: true },
      { id: 'c3', category: 'Discipline', title: 'Laboratory safety protocols active', description: 'Student safety in physics lab strictly enforced.', checked: true },
      { id: 'c4', category: 'Parent Relations', title: 'Courteous parent communication', description: 'Prompt and respectful communication during PTM consultations.', checked: true },
    ],
  },
  {
    id: 'rep-janvi',
    teacherName: 'Janvi Vadoliya',
    empCode: 'SSP-2015-018',
    subject: 'TGT English',
    wing: 'Middle Wing',
    avatarInitials: 'JV',
    avatarBg: '#0D9488',
    overallScore: 4.9,
    status: 'approved',
    period: 'Week 42 (Oct 2026)',
    criteria: [
      { id: 'c1', category: 'Punctuality', title: 'Punctual at lecture commencement', description: 'Reaches classroom promptly without delay.', checked: true },
      { id: 'c2', category: 'Work Quality', title: 'Regular notebook corrections', description: 'All student composition books marked with constructive notes.', checked: true },
      { id: 'c3', category: 'Discipline', title: 'Morning assembly duty participation', description: 'Maintains disciplined Middle Wing rows during prayers.', checked: true },
      { id: 'c4', category: 'Parent Relations', title: 'Parent queries addressed', description: 'Clear updates provided on student reading progress.', checked: true },
    ],
  },
  {
    id: 'rep-pramod',
    teacherName: 'Pramod Trivedi',
    empCode: 'SSP-2020-089',
    subject: 'PGT Mathematics',
    wing: 'Senior Secondary',
    avatarInitials: 'PT',
    avatarBg: '#D97706',
    overallScore: 3.9,
    status: 'pending_signature',
    period: 'Week 42 (Oct 2026)',
    criteria: [
      { id: 'c1', category: 'Punctuality', title: 'Punctual at lecture commencement', description: 'Arrived 5 minutes late to Class 10-B on Thursday.', checked: false },
      { id: 'c2', category: 'Work Quality', title: 'Weekly lesson planner submitted', description: 'Calculus lesson plan submitted 2 days overdue after reminder.', checked: false },
      { id: 'c3', category: 'Discipline', title: 'Classroom engagement & discipline', description: 'Supportive during remedial math clinics.', checked: true },
      { id: 'c4', category: 'Parent Relations', title: 'Parent consultation feedback', description: 'Addressed student board exam concerns constructively.', checked: true },
    ],
  },
  {
    id: 'rep-prinsi',
    teacherName: 'Prinsi Moliya',
    empCode: 'SSP-2022-114',
    subject: 'PRT Hindi',
    wing: 'Primary Wing',
    avatarInitials: 'PM',
    avatarBg: '#7C3AED',
    overallScore: 4.6,
    status: 'pending_signature',
    period: 'Week 42 (Oct 2026)',
    criteria: [
      { id: 'c1', category: 'Punctuality', title: 'Punctual at lecture commencement', description: 'Always at classroom door to receive primary students.', checked: true },
      { id: 'c2', category: 'Work Quality', title: 'Weekly lesson planner submitted', description: 'Visual flashcards and story activities integrated.', checked: true },
      { id: 'c3', category: 'Discipline', title: 'Primary dismissal bus duty', description: 'Oversees orderly dispersal at primary bus gate.', checked: true },
      { id: 'c4', category: 'Parent Relations', title: 'Nurturing parent rapport', description: 'Regular reassuring updates on student handwriting progress.', checked: true },
    ],
  },
];

export default function AdminPerformanceReports() {
  const { isTabletOrDesktop, gutter } = useResponsive();
  const [reports, setReports] = useState<TeacherAppraisalReport[]>(INITIAL_REPORTS);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [selectedWing, setSelectedWing] = useState<'All' | 'Senior Secondary' | 'Middle Wing' | 'Primary Wing'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const activeReport = reports.find((r) => r.id === selectedReportId);

  const handleToggleCriterion = (reportId: string, criterionId: string) => {
    setReports((prev) =>
      prev.map((rep) => {
        if (rep.id !== reportId) return rep;
        const updatedCriteria = rep.criteria.map((c) =>
          c.id === criterionId ? { ...c, checked: !c.checked } : c
        );
        const checkedCount = updatedCriteria.filter((c) => c.checked).length;
        const calculatedScore = Number(((checkedCount / updatedCriteria.length) * 5.0).toFixed(1));
        return {
          ...rep,
          criteria: updatedCriteria,
          overallScore: calculatedScore > 0 ? calculatedScore : 2.5,
        };
      })
    );
  };

  const handleCountersign = (reportId: string) => {
    setReports((prev) =>
      prev.map((rep) => (rep.id === reportId ? { ...rep, status: 'approved' } : rep))
    );
  };

  const filteredReports = reports.filter((r) => {
    const matchesWing = selectedWing === 'All' || r.wing === selectedWing;
    const matchesSearch =
      r.teacherName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.empCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesWing && matchesSearch;
  });

  // ── DETAILED CRITERIA VIEW ───────────────
  if (activeReport) {
    const r = activeReport;
    const isApproved = r.status === 'approved';
    const checkedCount = r.criteria.filter((c) => c.checked).length;

    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ResponsiveContainer maxWidth={840}>
            {/* Back button */}
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => setSelectedReportId(null)}
              activeOpacity={0.7}
            >
              <ArrowLeft size={16} color={DT.color.primary} strokeWidth={2.4} />
              <Text style={styles.backBtnText}>Back to Appraisals</Text>
            </TouchableOpacity>

            {/* Teacher Hero Card */}
            <View style={styles.heroCard}>
              <View style={styles.heroTop}>
                <View style={[styles.avatarCircle, { backgroundColor: r.avatarBg }]}>
                  <Text style={styles.avatarInitials}>{r.avatarInitials}</Text>
                </View>
                <View style={styles.heroDetails}>
                  <Text style={styles.heroName}>{r.teacherName}</Text>
                  <Text style={styles.heroRole}>{r.subject} • {r.wing}</Text>
                  <Text style={styles.heroCode}>{r.empCode} • {r.period}</Text>
                </View>
              </View>

              <View style={styles.heroDivider} />

              <View style={styles.scoreRow}>
                <View>
                  <Text style={styles.scoreLabel}>COMPOSITE APPRAISAL SCORE</Text>
                  <View style={styles.scoreNumRow}>
                    <Star size={18} color={DT.color.accent} fill={DT.color.accent} />
                    <Text style={styles.scoreValue}>{r.overallScore}</Text>
                    <Text style={styles.scoreMax}>/ 5.0</Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    isApproved ? { backgroundColor: DT.color.successBg } : { backgroundColor: DT.color.warningBg },
                  ]}
                >
                  {isApproved ? (
                    <CheckCircle2 size={13} color={DT.color.success} strokeWidth={2.4} />
                  ) : null}
                  <Text
                    style={[
                      styles.statusBadgeText,
                      isApproved ? { color: DT.color.success } : { color: DT.color.warning },
                    ]}
                  >
                    {isApproved ? 'Countersigned' : 'Pending Signature'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Criteria Checklist */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Evaluation Checklist</Text>
                <Text style={styles.cardSubtitle}>{checkedCount}/{r.criteria.length} Criteria Met</Text>
              </View>

              {r.criteria.map((item, idx) => {
                const isChecked = item.checked;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.criterionRow, idx > 0 && styles.rowBorder]}
                    onPress={() => handleToggleCriterion(r.id, item.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.checkIconWrapper}>
                      {isChecked ? (
                        <CheckCircle2 size={20} color={DT.color.success} strokeWidth={2.4} />
                      ) : (
                        <Circle size={20} color={DT.color.danger} strokeWidth={2} />
                      )}
                    </View>
                    <View style={styles.criterionInfo}>
                      <Text style={styles.criterionTitle}>{item.title}</Text>
                      <Text style={styles.criterionDesc}>{item.description}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Countersign Action */}
            {!isApproved && (
              <TouchableOpacity
                style={styles.countersignBtn}
                onPress={() => handleCountersign(r.id)}
                activeOpacity={0.8}
              >
                <ShieldCheck size={18} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.countersignBtnText}>Countersign & Approve Appraisal</Text>
              </TouchableOpacity>
            )}
          </ResponsiveContainer>
        </ScrollView>
      </View>
    );
  }

  // ── MAIN APPRAISAL LIST VIEW ─────────────
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Appraisal Hub</Text>
            <Text style={styles.subText}>Faculty performance evaluations & Principal countersignatures</Text>
          </View>

          {/* ── Search Bar ─────────────────────── */}
          <View style={styles.searchWrapper}>
            <Search size={18} color={DT.color.textMuted} strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search teacher by name, code, or subject..."
              placeholderTextColor={DT.color.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color={DT.color.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* ── Wing Filter Tabs ───────────────── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wingsRow}>
            {(['All', 'Senior Secondary', 'Middle Wing', 'Primary Wing'] as const).map((wing) => {
              const isActive = selectedWing === wing;
              return (
                <TouchableOpacity
                  key={wing}
                  style={[styles.wingPill, isActive && styles.wingPillActive]}
                  onPress={() => setSelectedWing(wing)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.wingPillText, isActive && styles.wingPillTextActive]}>
                    {wing}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ── Appraisal List ─────────────────── */}
          <ResponsiveGrid
            columns={isTabletOrDesktop ? 2 : 1}
            gap={DT.spacing.sm}
            style={styles.reportsList}
          >
            {filteredReports.map((r) => {
              const isApproved = r.status === 'approved';
              return (
                <TouchableOpacity
                  key={r.id}
                  style={styles.reportCard}
                  onPress={() => setSelectedReportId(r.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.avatarCircle, { backgroundColor: r.avatarBg }]}>
                    <Text style={styles.avatarInitials}>{r.avatarInitials}</Text>
                  </View>

                  <View style={styles.reportInfo}>
                    <View style={styles.reportTopLine}>
                      <Text style={styles.teacherName}>{r.teacherName}</Text>
                      <View style={styles.ratingBadge}>
                        <Star size={12} color={DT.color.accent} fill={DT.color.accent} />
                        <Text style={styles.ratingScore}>{r.overallScore}</Text>
                      </View>
                    </View>
                    <Text style={styles.subjectText}>{r.subject} • {r.wing}</Text>

                    <View style={styles.reportBottomLine}>
                      <Text style={styles.periodText}>{r.period}</Text>
                      <View
                        style={[
                          styles.statusPill,
                          isApproved ? { backgroundColor: DT.color.successBg } : { backgroundColor: DT.color.warningBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            isApproved ? { color: DT.color.success } : { color: DT.color.warning },
                          ]}
                        >
                          {isApproved ? 'Approved' : 'Pending'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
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
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DT.color.surface,
    borderWidth: 1,
    borderColor: DT.color.border,
    borderRadius: DT.radius.lg,
    paddingHorizontal: DT.spacing.md,
    height: 44,
    gap: 8,
    marginBottom: DT.spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...DT.font.bodyMd,
    color: DT.color.textPrimary,
    paddingVertical: 0,
  },
  wingsRow: {
    gap: DT.spacing.xs,
    paddingBottom: DT.spacing.md,
  },
  wingPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: DT.radius.full,
    backgroundColor: DT.color.surface,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
  },
  wingPillActive: {
    backgroundColor: DT.color.primary,
    borderColor: DT.color.primary,
  },
  wingPillText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 12,
  },
  wingPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  reportsList: {
    gap: DT.spacing.sm,
  },
  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    ...DT.shadow.sm,
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    ...DT.font.labelMd,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  reportInfo: {
    flex: 1,
  },
  reportTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teacherName: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: DT.color.surfaceDim,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
  },
  ratingScore: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  subjectText: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  reportBottomLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  periodText: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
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

  // Detail View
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
  heroCode: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  heroDivider: {
    height: 1,
    backgroundColor: DT.color.borderLight,
    marginVertical: DT.spacing.md,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreLabel: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  scoreNumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  scoreValue: {
    fontSize: 22,
    fontWeight: '800',
    color: DT.color.textPrimary,
  },
  scoreMax: {
    fontSize: 13,
    color: DT.color.textMuted,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: DT.radius.xs,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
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
  cardTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  cardSubtitle: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
  },
  criterionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  checkIconWrapper: {
    marginTop: 2,
  },
  criterionInfo: {
    flex: 1,
  },
  criterionTitle: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '600',
  },
  criterionDesc: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  countersignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: DT.color.primary,
    paddingVertical: 12,
    borderRadius: DT.radius.md,
    marginTop: DT.spacing.xs,
  },
  countersignBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
