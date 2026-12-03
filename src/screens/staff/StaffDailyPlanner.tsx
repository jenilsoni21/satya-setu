/**
 * StaffDailyPlanner — Daily Lesson Planner & Academic Checklist
 *
 * Modern minimalist lesson planner:
 * • Today's teaching schedule & classroom periods
 * • Interactive period checklist
 * • Quick Add Task & 1-click submission to Principal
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
  CalendarCheck,
  CheckCircle2,
  Clock,
  Plus,
  Send,
  Calendar,
  Check,
  Circle,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import { useAuth } from '@/lib/AuthProvider';
import { supabase } from '@/lib/supabaseClient';

interface PeriodPlan {
  period: string;
  time: string;
  classGroup: string;
  subject: string;
  topic: string;
  room: string;
  status: 'completed' | 'current' | 'upcoming';
}

const SAMPLE_PERIODS: PeriodPlan[] = [
  {
    period: 'Period 1',
    time: '08:30 – 09:15 AM',
    classGroup: 'Class 11-A',
    subject: 'Physics (Theory)',
    topic: 'Electrostatics & Coulomb’s Law',
    room: 'Room 204',
    status: 'completed',
  },
  {
    period: 'Period 3',
    time: '10:15 – 11:00 AM',
    classGroup: 'Class 12-B',
    subject: 'Physics Laboratory',
    topic: 'Optical Bench: Convex Lens Focal Length',
    room: 'Central Physics Lab',
    status: 'current',
  },
  {
    period: 'Period 5',
    time: '12:00 – 12:45 PM',
    classGroup: 'Class 9-C',
    subject: 'General Science',
    topic: 'Laws of Motion & Problem Sets',
    room: 'Room 108',
    status: 'upcoming',
  },
];

export default function StaffDailyPlanner() {
  const { profile } = useAuth();
  const { isTabletOrDesktop } = useResponsive();
  const [tasks, setTasks] = useState([
    { id: 't1', text: 'Set up convex lens apparatus for Period 3 Physics Lab', done: true },
    { id: 't2', text: 'Verify Class 11-A Chapter 3 numerical assignments', done: true },
    { id: 't3', text: 'Upload weekly revision worksheet to student portal', done: false },
    { id: 't4', text: 'Submit Week 42 Lesson Plan for Principal countersignature', done: false },
  ]);
  const [newTaskText, setNewTaskText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const loadPlanner = async () => {
      if (!profile?.id) return;
      try {
        const { data } = await supabase
          .from('daily_planners')
          .select('*')
          .eq('staff_id', profile.id)
          .eq('date', todayStr)
          .single();

        if (data?.checklist && Array.isArray(data.checklist) && data.checklist.length > 0) {
          setTasks(data.checklist.map((t: any) => ({
            id: t.id || Math.random().toString(),
            text: t.task || t.text,
            done: !!t.done,
          })));
        }
      } catch (e) {
        console.log('Error loading planner:', e);
      }
    };
    loadPlanner();
  }, [profile]);

  const savePlanner = async (updatedTasks: any[]) => {
    if (!profile?.id) return;
    try {
      await supabase.from('daily_planners').insert({
        staff_id: profile.id,
        date: todayStr,
        checklist: updatedTasks.map((t) => ({ id: t.id, task: t.text, done: t.done })),
        content: SAMPLE_PERIODS,
      });
    } catch (e) {
      console.log('Error saving planner to DB:', e);
    }
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => {
      const updated = prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      savePlanner(updated);
      return updated;
    });
  };

  const addTask = () => {
    if (!newTaskText.trim()) return;
    const newTask = { id: Date.now().toString(), text: newTaskText.trim(), done: false };
    setTasks((prev) => {
      const updated = [...prev, newTask];
      savePlanner(updated);
      return updated;
    });
    setNewTaskText('');
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Daily Planner</Text>
            <Text style={styles.subText}>Teaching periods, classroom tasks & CBSE compliance</Text>
          </View>

          {/* ── Weekly Submission Banner ───────── */}
          <View style={styles.submissionCard}>
            <View style={styles.submissionInfo}>
              <Text style={styles.submissionTitle}>Weekly Lesson Plan Status</Text>
              <Text style={styles.submissionSub}>
                {submitted
                  ? 'Plan submitted to Principal Divyansh Kugasiya'
                  : 'Submit before Monday 11:30 AM for weekly countersignature'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.submitPlanBtn, submitted && styles.submitPlanBtnDone]}
              onPress={() => setSubmitted(true)}
              disabled={submitted}
              activeOpacity={0.8}
            >
              {submitted ? (
                <Text style={styles.submitPlanBtnTextDone}>Submitted ✓</Text>
              ) : (
                <>
                  <Send size={13} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.submitPlanBtnText}>Submit</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Responsive Layout: 2 columns on tablet/desktop, 1 column on mobile */}
          <View style={[styles.mainLayout, isTabletOrDesktop && styles.desktopLayout]}>
            {/* Left Column: Today's Timetable Periods */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Today's Lectures & Labs</Text>
                  <Text style={styles.cardSubtitle}>3 Scheduled Periods</Text>
                </View>

                {SAMPLE_PERIODS.map((p, idx) => {
                  const isCompleted = p.status === 'completed';
                  const isCurrent = p.status === 'current';
                  return (
                    <View key={idx} style={[styles.periodRow, idx > 0 && styles.rowBorder]}>
                      <View style={styles.periodTimeCol}>
                        <Text style={styles.periodNum}>{p.period}</Text>
                        <Text style={styles.periodTime}>{p.time}</Text>
                      </View>

                      <View style={styles.periodDetails}>
                        <View style={styles.periodTopLine}>
                          <Text style={styles.periodClass}>{p.classGroup} • {p.subject}</Text>
                          <View
                            style={[
                              styles.periodStatusBadge,
                              isCompleted
                                ? { backgroundColor: DT.color.successBg }
                                : isCurrent
                                ? { backgroundColor: DT.color.primaryLight }
                                : { backgroundColor: DT.color.surfaceDim },
                            ]}
                          >
                            <Text
                              style={[
                                styles.periodStatusText,
                                isCompleted
                                  ? { color: DT.color.success }
                                  : isCurrent
                                  ? { color: DT.color.primary }
                                  : { color: DT.color.textMuted },
                              ]}
                            >
                              {isCompleted ? 'Completed' : isCurrent ? 'Ongoing' : 'Upcoming'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.periodTopic}>{p.topic}</Text>
                        <Text style={styles.periodRoom}>{p.room}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Right Column: Daily Task Checklist */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Daily Checklist</Text>
                  <Text style={styles.cardSubtitle}>
                    {tasks.filter((t) => t.done).length}/{tasks.length} Completed
                  </Text>
                </View>

                {tasks.map((task, idx) => (
                  <TouchableOpacity
                    key={task.id}
                    style={[styles.taskRow, idx > 0 && styles.rowBorder]}
                    onPress={() => toggleTask(task.id)}
                    activeOpacity={0.7}
                  >
                    {task.done ? (
                      <CheckCircle2 size={18} color={DT.color.success} strokeWidth={2.4} />
                    ) : (
                      <Circle size={18} color={DT.color.textMuted} strokeWidth={1.8} />
                    )}
                    <Text
                      style={[
                        styles.taskText,
                        task.done && styles.taskTextDone,
                      ]}
                    >
                      {task.text}
                    </Text>
                  </TouchableOpacity>
                ))}

                {/* Quick Add Task */}
                <View style={styles.addTaskRow}>
                  <TextInput
                    style={styles.addTaskInput}
                    placeholder="Add personal task or note..."
                    placeholderTextColor={DT.color.textMuted}
                    value={newTaskText}
                    onChangeText={setNewTaskText}
                    onSubmitEditing={addTask}
                  />
                  <TouchableOpacity
                    style={styles.addTaskBtn}
                    onPress={addTask}
                    activeOpacity={0.7}
                  >
                    <Plus size={16} color="#FFFFFF" strokeWidth={2.4} />
                  </TouchableOpacity>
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
  submissionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: DT.color.surface,
    padding: DT.spacing.md,
    borderRadius: DT.radius.lg,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
    marginBottom: DT.spacing.md,
    gap: 12,
    ...DT.shadow.sm,
  },
  submissionInfo: {
    flex: 1,
  },
  submissionTitle: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  submissionSub: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  submitPlanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DT.color.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: DT.radius.md,
  },
  submitPlanBtnDone: {
    backgroundColor: DT.color.successBg,
  },
  submitPlanBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  submitPlanBtnTextDone: {
    color: DT.color.success,
    fontWeight: '700',
    fontSize: 12,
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
  periodRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: DT.spacing.sm,
    gap: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  periodTimeCol: {
    width: 90,
  },
  periodNum: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    fontWeight: '700',
  },
  periodTime: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 10,
    marginTop: 1,
  },
  periodDetails: {
    flex: 1,
  },
  periodTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  periodClass: {
    ...DT.font.labelSm,
    color: DT.color.primary,
    fontWeight: '700',
  },
  periodStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: DT.radius.xs,
  },
  periodStatusText: {
    fontSize: 9,
    fontWeight: '700',
  },
  periodTopic: {
    ...DT.font.bodySm,
    color: DT.color.textPrimary,
    fontSize: 12,
    marginTop: 2,
  },
  periodRoom: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  taskText: {
    ...DT.font.bodySm,
    color: DT.color.textPrimary,
    flex: 1,
  },
  taskTextDone: {
    color: DT.color.textMuted,
    textDecorationLine: 'line-through',
  },
  addTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: DT.spacing.sm,
    paddingTop: DT.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: DT.color.borderLight,
  },
  addTaskInput: {
    flex: 1,
    backgroundColor: DT.color.surfaceDim,
    borderRadius: DT.radius.md,
    paddingHorizontal: DT.spacing.sm,
    height: 38,
    ...DT.font.bodySm,
    color: DT.color.textPrimary,
    borderWidth: 1,
    borderColor: DT.color.border,
  },
  addTaskBtn: {
    width: 38,
    height: 38,
    borderRadius: DT.radius.md,
    backgroundColor: DT.color.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
