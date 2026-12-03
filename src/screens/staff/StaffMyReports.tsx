/**
 * StaffMyReports — Personal Performance & CBSE Appraisal Dossier
 *
 * Modern minimalist teacher appraisal dossier:
 * • Composite Appraisal Score (4.8 / 5.0 Exemplary)
 * • Term switcher (Term 2 Current, Term 1, Annual)
 * • Evaluation rubrics breakdown (Punctuality, Pedagogy, CBSE Audit, Lab Safety)
 * • Principal commentary & countersignature log
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {
  Star,
  CheckCircle2,
  ShieldCheck,
  Award,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';

export default function StaffMyReports() {
  const { isTabletOrDesktop } = useResponsive();
  const [activeTab, setActiveTab] = useState<'term2' | 'term1' | 'annual'>('term2');

  const rubrics = [
    { label: 'Morning Punctuality & Gate Transit', score: '9.8 / 10', grade: 'Exemplary', desc: 'Average gate check-in at 07:42 AM across all academic days' },
    { label: 'Curriculum & Pedagogy Delivery', score: '9.4 / 10', grade: 'Exemplary', desc: 'Class 11-A physics syllabus 100% on schedule' },
    { label: 'CBSE Lesson Planner Submissions', score: '10 / 10', grade: 'Perfect', desc: 'All weekly lesson plans submitted before Monday 11:30 AM' },
    { label: 'Laboratory Safety & Student Care', score: '9.6 / 10', grade: 'Distinction', desc: 'Full compliance with central laboratory safety protocols' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer maxWidth={960}>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Appraisals & Reports</Text>
            <Text style={styles.subText}>Official evaluations & Principal countersignatures</Text>
          </View>

          {/* Responsive Layout: 2 columns on tablet/desktop, 1 column on mobile */}
          <View style={[styles.mainLayout, isTabletOrDesktop && styles.desktopLayout]}>
            {/* Left Column: Score Hero & Principal Commentary */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Score Hero Card ────────────────── */}
              <View style={styles.heroCard}>
                <View style={styles.heroTop}>
                  <View>
                    <Text style={styles.academicTag}>Academic Session 2024–25</Text>
                    <Text style={styles.overallRatingTitle}>Composite Score</Text>
                  </View>
                  <View style={styles.gradeBadge}>
                    <Text style={styles.gradeBadgeText}>Exemplary</Text>
                  </View>
                </View>

                <View style={styles.scoreRow}>
                  <Text style={styles.bigScore}>4.8</Text>
                  <Text style={styles.maxScore}>/ 5.0</Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={16} color={DT.color.accent} fill={DT.color.accent} />
                    ))}
                  </View>
                </View>
              </View>

              {/* ── Principal Commentary ───────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.titleRow}>
                    <ShieldCheck size={18} color={DT.color.primary} strokeWidth={2} />
                    <Text style={styles.cardTitle}>Principal Countersignature</Text>
                  </View>
                </View>

                <View style={styles.commentContent}>
                  <Text style={styles.commentQuote}>
                    "Rajvi consistently demonstrates exemplary teaching pedagogy and dedicated mentorship in Physics. Lesson planners and practical journals are maintained flawlessly."
                  </Text>
                  <Text style={styles.signerName}>— Divyansh Kugasiya, Principal & Academic Director</Text>
                </View>
              </View>
            </View>

            {/* Right Column: Term Switcher & Rubrics */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Term Switcher ──────────────────── */}
              <View style={styles.termRow}>
                {[
                  { key: 'term2', label: 'Term 2 (Current)' },
                  { key: 'term1', label: 'Term 1 Evaluation' },
                  { key: 'annual', label: 'Annual 2023–24' },
                ].map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.termBtn, activeTab === t.key && styles.termBtnActive]}
                    onPress={() => setActiveTab(t.key as any)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.termBtnText, activeTab === t.key && styles.termBtnTextActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* ── Rubric Breakdown ───────────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.titleRow}>
                    <Award size={18} color={DT.color.primary} strokeWidth={2} />
                    <Text style={styles.cardTitle}>Evaluation Rubrics</Text>
                  </View>
                </View>

                {rubrics.map((r, idx) => (
                  <View key={idx} style={[styles.rubricRow, idx > 0 && styles.rowBorder]}>
                    <View style={styles.rubricTop}>
                      <Text style={styles.rubricLabel}>{r.label}</Text>
                      <View style={styles.rubricBadge}>
                        <Text style={styles.rubricScore}>{r.score}</Text>
                      </View>
                    </View>
                    <Text style={styles.rubricDesc}>{r.desc}</Text>
                    <View style={styles.rubricBottom}>
                      <CheckCircle2 size={12} color={DT.color.success} strokeWidth={2.4} />
                      <Text style={styles.rubricGrade}>{r.grade}</Text>
                    </View>
                  </View>
                ))}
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
  heroCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.lg,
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
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  academicTag: {
    ...DT.font.labelSm,
    color: DT.color.primary,
    fontWeight: '700',
  },
  overallRatingTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
    marginTop: 2,
  },
  gradeBadge: {
    backgroundColor: DT.color.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  gradeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: DT.color.success,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: DT.spacing.sm,
  },
  bigScore: {
    fontSize: 32,
    fontWeight: '800',
    color: DT.color.textPrimary,
  },
  maxScore: {
    fontSize: 14,
    color: DT.color.textMuted,
    fontWeight: '600',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 3,
    marginLeft: 6,
  },
  termRow: {
    flexDirection: 'row',
    backgroundColor: DT.color.surfaceDim,
    borderRadius: DT.radius.md,
    padding: 3,
    marginBottom: DT.spacing.md,
  },
  termBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: DT.radius.sm,
  },
  termBtnActive: {
    backgroundColor: DT.color.surface,
    ...DT.shadow.sm,
  },
  termBtnText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 11,
  },
  termBtnTextActive: {
    color: DT.color.primary,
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    ...DT.font.h4,
    color: DT.color.textPrimary,
  },
  rubricRow: {
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  rubricTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rubricLabel: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  rubricBadge: {
    backgroundColor: DT.color.surfaceDim,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
  },
  rubricScore: {
    ...DT.font.labelSm,
    color: DT.color.primary,
    fontWeight: '700',
  },
  rubricDesc: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  rubricBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  rubricGrade: {
    ...DT.font.labelSm,
    color: DT.color.success,
    fontSize: 10,
    fontWeight: '700',
  },
  commentContent: {
    paddingTop: DT.spacing.xs,
  },
  commentQuote: {
    ...DT.font.bodySm,
    color: DT.color.textPrimary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  signerName: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    marginTop: DT.spacing.sm,
  },
});
