/**
 * RegistrarLiveLogsScreen — Real-Time Gate Attendance Feed
 *
 * Modern minimalist gate logs:
 * • Live stream of campus check-ins & check-outs
 * • Clean Entry (IN) / Exit (OUT) indicators
 * • Direction & punctuality filter pills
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
  Search,
  RotateCw,
  X,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';
import { supabase } from '@/lib/supabaseClient';

interface TransitRecord {
  id: string;
  name: string;
  role: string;
  dept: string;
  time: string;
  type: 'IN' | 'OUT';
  status: 'normal' | 'late';
}

const SAMPLE_TRANSITS: TransitRecord[] = [
  {
    id: 'tr-1',
    name: 'Rajvi Zinzuvadiya',
    role: 'PGT Senior Physics',
    dept: 'Senior Secondary',
    time: '08:14 AM',
    type: 'IN',
    status: 'normal',
  },
  {
    id: 'tr-2',
    name: 'Dr. Alok Nath Mukherjee',
    role: 'HOD Chemistry',
    dept: 'Science Wing',
    time: '08:19 AM',
    type: 'IN',
    status: 'normal',
  },
  {
    id: 'tr-3',
    name: 'Mr. Rajesh Kumar Verma',
    role: 'PGT Mathematics',
    dept: 'Maths Dept',
    time: '08:34 AM',
    type: 'IN',
    status: 'late',
  },
  {
    id: 'tr-4',
    name: 'Mrs. Pooja Bhupendra Vyas',
    role: 'Mathematics Faculty',
    dept: 'Middle Wing',
    time: '08:05 AM',
    type: 'IN',
    status: 'normal',
  },
  {
    id: 'tr-5',
    name: 'Balwinder Singh',
    role: 'Senior Lab Attendant',
    dept: 'Support',
    time: '07:15 AM',
    type: 'IN',
    status: 'normal',
  },
  {
    id: 'tr-6',
    name: 'Ms. Rajeshwari Patel',
    role: 'TGT Mathematics',
    dept: 'Middle Wing',
    time: '08:11 AM',
    type: 'IN',
    status: 'normal',
  },
];

export default function RegistrarLiveLogsScreen() {
  const [filterType, setFilterType] = useState<'ALL' | 'IN' | 'OUT' | 'LATE'>('ALL');
  const [search, setSearch] = useState('');
  const [transits, setTransits] = useState<TransitRecord[]>(SAMPLE_TRANSITS);

  const loadTransits = async () => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const { data } = await supabase
        .from('attendance')
        .select('*')
        .eq('date', todayStr)
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        const mapped: TransitRecord[] = data.map((d: any) => {
          const profile = d.profiles || {};
          const dt = d.check_in_time ? new Date(d.check_in_time) : new Date();
          const timeStr = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
          const isLate = d.status === 'half_day' || (dt.getHours() === 8 && dt.getMinutes() > 20) || dt.getHours() > 8;
          return {
            id: d.id,
            name: profile.full_name || d.full_name || 'Staff Member',
            role: profile.designation || 'Faculty',
            dept: profile.department || 'Academics',
            time: timeStr,
            type: d.check_out_time ? 'OUT' : 'IN',
            status: isLate ? 'late' : 'normal',
          };
        });
        setTransits(mapped);
      }
    } catch (e) {
      console.log('Error loading registrar logs:', e);
    }
  };

  useEffect(() => {
    loadTransits();
  }, []);

  const filtered = transits.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.role.toLowerCase().includes(search.toLowerCase()) ||
      t.dept.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    if (filterType === 'IN') return t.type === 'IN';
    if (filterType === 'OUT') return t.type === 'OUT';
    if (filterType === 'LATE') return t.status === 'late';
    return true;
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer maxWidth={960}>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Gate Transit Feed</Text>
            <Text style={styles.subText}>Real-time campus arrival & departure logs</Text>
          </View>

          {/* ── Search Bar ─────────────────────── */}
          <View style={styles.searchWrapper}>
            <Search size={16} color="#8892B0" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search gate logs..."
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

          {/* ── Filter Pills ───────────────────── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {(['ALL', 'IN', 'OUT', 'LATE'] as const).map((ft) => {
              const isActive = filterType === ft;
              return (
                <TouchableOpacity
                  key={ft}
                  style={[styles.filterPill, isActive && styles.filterPillActive]}
                  onPress={() => setFilterType(ft)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                    {ft === 'ALL' ? 'All Transits' : ft === 'IN' ? 'Check-Ins' : ft === 'OUT' ? 'Check-Outs' : 'Late Arrivals'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ── Transits List ──────────────────── */}
          <View style={styles.card}>
            {filtered.map((item, idx) => {
              const isLate = item.status === 'late';
              return (
                <View key={item.id} style={[styles.transitRow, idx > 0 && styles.rowBorder]}>
                  <View style={styles.transitLeft}>
                    <View
                      style={[
                        styles.directionBadge,
                        item.type === 'IN' ? styles.badgeIn : styles.badgeOut,
                      ]}
                    >
                      <Text
                        style={[
                          styles.directionText,
                          item.type === 'IN' ? { color: '#64FFDA' } : { color: '#60A5FA' },
                        ]}
                      >
                        {item.type}
                      </Text>
                    </View>

                    <View style={styles.transitInfo}>
                      <Text style={styles.transitName}>{item.name}</Text>
                      <Text style={styles.transitRole}>{item.role} • {item.dept}</Text>
                    </View>
                  </View>

                  <View style={styles.transitRight}>
                    <Text style={styles.transitTime}>{item.time}</Text>
                    {isLate && (
                      <View style={styles.lateBadge}>
                        <Text style={styles.lateBadgeText}>Late</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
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
  transitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  transitLeft: {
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
  badgeIn: {
    backgroundColor: 'rgba(100, 255, 218, 0.15)',
  },
  badgeOut: {
    backgroundColor: 'rgba(96, 165, 250, 0.15)',
  },
  directionText: {
    fontSize: 10,
    fontWeight: '800',
  },
  transitInfo: {
    flex: 1,
  },
  transitName: {
    ...DT.font.labelMd,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  transitRole: {
    ...DT.font.bodySm,
    color: '#8892B0',
    fontSize: 11,
    marginTop: 1,
  },
  transitRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  transitTime: {
    ...DT.font.labelSm,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  lateBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: DT.radius.xs,
  },
  lateBadgeText: {
    color: DT.color.warning,
    fontSize: 9,
    fontWeight: '700',
  },
});
