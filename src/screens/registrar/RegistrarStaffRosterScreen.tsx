/**
 * RegistrarStaffRosterScreen — Real-Time Faculty Campus Roster
 *
 * Modern minimalist gate roster:
 * • Campus head count summary (118 Checked-In / 150 Total Cadre)
 * • Instant search bar (Staff name, Employee code)
 * • Filter tabs: All, Checked-In, Pending, Exceptions
 * • Manual gate override check-in action
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Check,
  X,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import ResponsiveGrid from '@/components/responsive/ResponsiveGrid';
import { supabase } from '@/lib/supabaseClient';

interface RosterMember {
  id: string;
  name: string;
  role: string;
  code: string;
  dept: string;
  status: 'checked_in' | 'pending' | 'exception';
  checkInTime?: string;
}

const SAMPLE_ROSTER: RosterMember[] = [
  { id: 'r1', name: 'Rajvi Zinzuvadiya', role: 'PGT Senior Physics', code: 'SSP-2018-042', dept: 'Senior Science', status: 'checked_in', checkInTime: '08:14 AM' },
  { id: 'r2', name: 'Janvi Vadoliya', role: 'TGT English', code: 'SSP-2015-018', dept: 'Middle Wing', status: 'checked_in', checkInTime: '07:38 AM' },
  { id: 'r3', name: 'Pramod Trivedi', role: 'PGT Mathematics', code: 'SSP-2020-089', dept: 'Mathematics', status: 'exception', checkInTime: '08:34 AM (Late)' },
  { id: 'r4', name: 'Prinsi Moliya', role: 'PRT Hindi', code: 'SSP-2022-114', dept: 'Primary Wing', status: 'checked_in', checkInTime: '08:05 AM' },
  { id: 'r5', name: 'Alok Nath Mukherjee', role: 'PGT Chemistry', code: 'SSP-2017-033', dept: 'Senior Science', status: 'checked_in', checkInTime: '07:50 AM' },
  { id: 'r6', name: 'Anjali Deshmukh', role: 'PRT Hindi', code: 'SSP-2023-145', dept: 'Primary Wing', status: 'pending' },
];

export default function RegistrarStaffRosterScreen() {
  const { isTabletOrDesktop } = useResponsive();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'checked_in' | 'pending' | 'exception'>('all');
  const [overriddenList, setOverriddenList] = useState<string[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>(SAMPLE_ROSTER);

  const loadRoster = async () => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const { data: profiles } = await supabase.from('profiles').select('*').order('full_name', { ascending: true });
      const { data: punches } = await supabase.from('attendance').select('*').eq('date', todayStr);

      if (profiles && profiles.length > 0) {
        const mapped: RosterMember[] = profiles.map((p: any) => {
          const punch = punches?.find((a: any) => a.staff_id === p.id);
          let status: 'checked_in' | 'pending' | 'exception' = 'pending';
          let checkInTime = undefined;

          if (punch) {
            const dt = punch.check_in_time ? new Date(punch.check_in_time) : new Date();
            const timeStr = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
            if (punch.status === 'half_day' || (dt.getHours() === 8 && dt.getMinutes() > 20) || dt.getHours() > 8) {
              status = 'exception';
              checkInTime = `${timeStr} (Late)`;
            } else {
              status = 'checked_in';
              checkInTime = timeStr;
            }
          }

          return {
            id: p.id,
            name: p.full_name,
            role: p.designation || 'Faculty Member',
            code: p.employee_code,
            dept: p.department || 'Academics',
            status,
            checkInTime,
          };
        });
        setRoster(mapped);
      }
    } catch (e) {
      console.log('Error loading dynamic roster:', e);
    }
  };

  useEffect(() => {
    loadRoster();
  }, []);

  const handleManualCheckIn = async (id: string) => {
    setOverriddenList((prev) => [...prev, id]);
    try {
      await supabase.from('attendance').insert({
        staff_id: id,
        terminal_id: 'Gate 01 (Registrar Override)',
        verification: 'manual',
        confidence: 100.0,
        notes: 'Manual gate override check-in by Registrar',
      });
      loadRoster();
    } catch (e) {
      console.log('Error recording manual check-in:', e);
    }
  };

  const filtered = roster.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.code.toLowerCase().includes(search.toLowerCase()) ||
      m.dept.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    if (filter === 'all') return true;
    if (overriddenList.includes(m.id)) {
      return filter === 'checked_in';
    }
    return m.status === filter;
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer maxWidth={960}>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Daily Headcount Roster</Text>
            <Text style={styles.subText}>118 / 150 Faculty & Staff on Campus</Text>
          </View>

          {/* ── Search Input ────────────────────── */}
          <View style={styles.searchWrapper}>
            <Search size={16} color="#8892B0" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by faculty name or code..."
              placeholderTextColor="#64748B"
              value={search}
              onChangeText={setSearch}
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')}>
                <X size={16} color="#8892B0" />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* ── Filter Tabs ─────────────────────── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {[
              { key: 'all', label: 'All Roster' },
              { key: 'checked_in', label: 'Checked-In' },
              { key: 'pending', label: 'Pending' },
              { key: 'exception', label: 'Late' },
            ].map((ft) => {
              const isActive = filter === ft.key;
              return (
                <TouchableOpacity
                  key={ft.key}
                  style={[styles.filterPill, isActive && styles.filterPillActive]}
                  onPress={() => setFilter(ft.key as any)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                    {ft.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ── Roster List / Grid ─────────────────────── */}
          {isTabletOrDesktop ? (
            <ResponsiveGrid columns={2} gap={DT.spacing.sm}>
              {filtered.map((m) => {
                const isOverridden = overriddenList.includes(m.id);
                const isCheckedIn = isOverridden || m.status === 'checked_in';
                const isException = !isOverridden && m.status === 'exception';

                return (
                  <View key={m.id} style={styles.gridCard}>
                    <View style={styles.rosterLeft}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {m.name.replace('Dr. ', '').replace('Mrs. ', '').replace('Mr. ', '').replace('Ms. ', '').split(' ').map((n) => n[0]).slice(0, 2).join('')}
                        </Text>
                      </View>

                      <View style={styles.rosterInfo}>
                        <Text style={styles.rosterName}>{m.name}</Text>
                        <Text style={styles.rosterRole}>{m.role} • {m.code}</Text>
                      </View>
                    </View>

                    <View style={styles.rosterRight}>
                      {isCheckedIn ? (
                        <View style={styles.checkedInBadge}>
                          <CheckCircle2 size={13} color="#64FFDA" strokeWidth={2.4} />
                          <Text style={styles.checkedInBadgeText}>{isOverridden ? 'Manual' : m.checkInTime}</Text>
                        </View>
                      ) : isException ? (
                        <View style={styles.exceptionBadge}>
                          <Clock size={13} color={DT.color.warning} strokeWidth={2.4} />
                          <Text style={styles.exceptionBadgeText}>Late</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.manualCheckInBtn}
                          onPress={() => handleManualCheckIn(m.id)}
                          activeOpacity={0.8}
                        >
                          <Check size={13} color="#0B132B" strokeWidth={2.5} />
                          <Text style={styles.manualCheckInBtnText}>Check In</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </ResponsiveGrid>
          ) : (
            <View style={styles.card}>
              {filtered.map((m, idx) => {
                const isOverridden = overriddenList.includes(m.id);
                const isCheckedIn = isOverridden || m.status === 'checked_in';
                const isException = !isOverridden && m.status === 'exception';

                return (
                  <View key={m.id} style={[styles.rosterRow, idx > 0 && styles.rowBorder]}>
                    <View style={styles.rosterLeft}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {m.name.replace('Dr. ', '').replace('Mrs. ', '').replace('Mr. ', '').replace('Ms. ', '').split(' ').map((n) => n[0]).slice(0, 2).join('')}
                        </Text>
                      </View>

                      <View style={styles.rosterInfo}>
                        <Text style={styles.rosterName}>{m.name}</Text>
                        <Text style={styles.rosterRole}>{m.role} • {m.code}</Text>
                      </View>
                    </View>

                    <View style={styles.rosterRight}>
                      {isCheckedIn ? (
                        <View style={styles.checkedInBadge}>
                          <CheckCircle2 size={13} color="#64FFDA" strokeWidth={2.4} />
                          <Text style={styles.checkedInBadgeText}>{isOverridden ? 'Manual' : m.checkInTime}</Text>
                        </View>
                      ) : isException ? (
                        <View style={styles.exceptionBadge}>
                          <Clock size={13} color={DT.color.warning} strokeWidth={2.4} />
                          <Text style={styles.exceptionBadgeText}>Late</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.manualCheckInBtn}
                          onPress={() => handleManualCheckIn(m.id)}
                          activeOpacity={0.8}
                        >
                          <Check size={13} color="#0B132B" strokeWidth={2.5} />
                          <Text style={styles.manualCheckInBtnText}>Check In</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07101d',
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
    color: '#FFFFFF',
  },
  subText: {
    ...DT.font.bodySm,
    color: '#94A3B8',
    marginTop: 1,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0b1c30',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: DT.radius.lg,
    paddingHorizontal: DT.spacing.md,
    height: 42,
    gap: 8,
    marginBottom: DT.spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...DT.font.bodyMd,
    color: '#FFFFFF',
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: DT.spacing.xs,
    marginBottom: DT.spacing.md,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: DT.radius.full,
    backgroundColor: '#0b1c30',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  filterPillActive: {
    backgroundColor: 'rgba(100, 255, 218, 0.15)',
    borderColor: DT.color.accent,
  },
  filterPillText: {
    ...DT.font.labelSm,
    color: '#94A3B8',
    fontSize: 11,
  },
  filterPillTextActive: {
    color: DT.color.accent,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#0b1c30',
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  gridCard: {
    backgroundColor: '#0b1c30',
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rosterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  rosterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...DT.font.labelSm,
    color: DT.color.accent,
    fontWeight: '700',
  },
  rosterInfo: {
    flex: 1,
  },
  rosterName: {
    ...DT.font.labelMd,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  rosterRole: {
    ...DT.font.bodySm,
    color: '#8892B0',
    fontSize: 11,
    marginTop: 1,
  },
  rosterRight: {
    alignItems: 'flex-end',
  },
  checkedInBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(100, 255, 218, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  checkedInBadgeText: {
    color: DT.color.accent,
    fontSize: 10,
    fontWeight: '700',
  },
  exceptionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  exceptionBadgeText: {
    color: DT.color.warning,
    fontSize: 10,
    fontWeight: '700',
  },
  manualCheckInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: DT.color.accent,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: DT.radius.xs,
  },
  manualCheckInBtnText: {
    color: '#0B132B',
    fontSize: 11,
    fontWeight: '800',
  },
});
