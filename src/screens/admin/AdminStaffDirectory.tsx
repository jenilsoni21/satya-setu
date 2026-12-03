/**
 * AdminStaffDirectory — Staff Directory & Cadre Management
 *
 * Modern minimalist staff directory:
 * • Instant search by faculty name, designation, or employee code
 * • Wing filter chips (All, Teaching, Admin, Support)
 * • Direct "Add Staff Member" modal
 * • Clear staff cards with attendance status and Face Biometric chip
 * • One-tap "Register Face" action for administrators
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {
  Search,
  UserPlus,
  ChevronRight,
  X,
  Check,
  ShieldCheck,
  Camera,
  ShieldAlert,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import { faceRecognitionService, BiometricStatus } from '@/services/faceRecognitionService';
import { supabase } from '@/lib/supabaseClient';

export interface StaffCardData {
  id: string;
  name: string;
  role: string;
  code: string;
  dept: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  checkInTime?: string;
  avatarColor: string;
  biometricStatus?: 'not_registered' | 'pending' | 'registered' | 'verification_failed' | 'revoked';
}

const INITIAL_STAFF: StaffCardData[] = [
  {
    id: 'ssp-staff-01',
    name: 'Rajvi Zinzuvadiya',
    role: 'PGT Senior Physics & Class Teacher 11-A',
    code: 'SSP-2018-042',
    dept: 'Senior Secondary Science',
    status: 'present',
    checkInTime: '07:42 AM',
    avatarColor: '#1E3A8A',
    biometricStatus: 'registered',
  },
  {
    id: 'ssp-staff-02',
    name: 'Janvi Vadoliya',
    role: 'TGT English & Headmistress Middle Wing',
    code: 'SSP-2015-018',
    dept: 'Middle Wing',
    status: 'present',
    checkInTime: '07:38 AM',
    avatarColor: '#0284C7',
    biometricStatus: 'registered',
  },
  {
    id: 'ssp-staff-03',
    name: 'Pramod Trivedi',
    role: 'PGT Mathematics & Exam Controller',
    code: 'SSP-2020-089',
    dept: 'Dept. Mathematics',
    status: 'late',
    checkInTime: '08:14 AM',
    avatarColor: '#D97706',
    biometricStatus: 'not_registered',
  },
  {
    id: 'ssp-staff-04',
    name: 'Prinsi Moliya',
    role: 'PRT Hindi & Cultural Coordinator',
    code: 'SSP-2022-114',
    dept: 'Primary Wing',
    status: 'present',
    checkInTime: '08:05 AM',
    avatarColor: '#7C3AED',
    biometricStatus: 'not_registered',
  },
  {
    id: 'ssp-staff-05',
    name: 'Alok Nath Mukherjee',
    role: 'PGT Chemistry & HOD Science',
    code: 'SSP-2017-033',
    dept: 'Senior Secondary Science',
    status: 'present',
    checkInTime: '07:50 AM',
    avatarColor: '#0D9488',
    biometricStatus: 'registered',
  },
];

interface AdminStaffDirectoryProps {
  onSelectStaff?: (staff: StaffCardData) => void;
  onRegisterFace?: (staff: StaffCardData) => void;
  selectedStaffId?: string;
}

export default function AdminStaffDirectory({
  onSelectStaff,
  onRegisterFace,
  selectedStaffId,
}: AdminStaffDirectoryProps) {
  const { isSmallMobile, isMobile, isTabletOrDesktop, maxContentWidth, maxModalWidth, screenPadding } = useResponsive();
  const [staffList, setStaffList] = useState<StaffCardData[]>(INITIAL_STAFF);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);

  // New staff form state
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newCode, setNewCode] = useState('');

  // Load staff directly from PostgreSQL and sync biometric statuses
  useEffect(() => {
    const fetchStaffDirectory = async () => {
      try {
        const { data: profiles, error } = await supabase
          .from('profiles')
          .select('*')
          .order('full_name', { ascending: true });

        const statuses = await faceRecognitionService.getRosterStatuses();
        const colors = ['#1E3A8A', '#0284C7', '#D97706', '#7C3AED', '#0D9488', '#059669', '#DC2626'];

        if (profiles && profiles.length > 0) {
          const mapped: StaffCardData[] = profiles.map((p: any, idx: number) => {
            const bStatus = statuses?.find(
              (s) => s.staff_id === p.id || s.employee_code === p.employee_code
            );
            return {
              id: p.id,
              name: p.full_name,
              role: p.designation || (p.role === 'admin' ? 'Principal & Director' : p.role === 'registrar' ? 'Gate Registrar' : 'Faculty Member'),
              code: p.employee_code,
              dept: p.department || (p.role === 'admin' ? 'Administration' : 'Academic Wing'),
              status: 'present',
              checkInTime: '08:15 AM',
              avatarColor: colors[idx % colors.length],
              biometricStatus: bStatus?.registration_status || 'not_registered',
            };
          });
          setStaffList(mapped);
        } else if (statuses && statuses.length > 0) {
          setStaffList((prev) =>
            prev.map((staff) => {
              const found = statuses.find(
                (s) => s.staff_id === staff.id || s.employee_code === staff.code
              );
              if (found) {
                return { ...staff, biometricStatus: found.registration_status };
              }
              return staff;
            })
          );
        }
      } catch (err) {
        console.log('Error loading staff from PostgreSQL:', err);
      }
    };

    fetchStaffDirectory();
  }, []);

  const filterChips = [
    { label: 'All', count: staffList.length },
    { label: 'Teaching', count: staffList.filter((s) => s.role.includes('PGT') || s.role.includes('TGT') || s.role.includes('PRT')).length },
    { label: 'Registered', count: staffList.filter((s) => s.biometricStatus === 'registered').length },
    { label: 'Unregistered', count: staffList.filter((s) => s.biometricStatus !== 'registered').length },
  ];

  const handleCreateStaff = async () => {
    if (!newName.trim()) return;
    const assignedCode = newCode.trim() || `SSP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const roleTitle = newRole.trim() || 'Faculty Member';
    const deptTitle = newDept.trim() || 'General Academics';

    const newStaffMember: StaffCardData = {
      id: `ssp-staff-${Date.now()}`,
      name: newName.trim(),
      role: roleTitle,
      dept: deptTitle,
      code: assignedCode,
      status: 'present',
      checkInTime: 'Just now',
      avatarColor: '#4F46E5',
      biometricStatus: 'not_registered',
    };
    setStaffList((prev) => [newStaffMember, ...prev]);

    // Persist into PostgreSQL profiles
    try {
      await supabase.from('profiles').insert({
        full_name: newName.trim(),
        email: `${assignedCode.toLowerCase()}@satyasetu.edu`,
        role: 'staff',
        employee_code: assignedCode,
        department: deptTitle,
        designation: roleTitle,
        is_active: true,
      });
    } catch (e) {
      console.log('Error saving new profile to DB:', e);
    }

    setNewName('');
    setNewRole('');
    setNewDept('');
    setNewCode('');
    setShowAddModal(false);
  };

  const filteredStaff = staffList.filter((staff) => {
    const matchesSearch =
      staff.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      staff.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      staff.dept.toLowerCase().includes(searchQuery.toLowerCase()) ||
      staff.role.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedFilter === 'Teaching') return staff.role.includes('PGT') || staff.role.includes('TGT') || staff.role.includes('PRT');
    if (selectedFilter === 'Registered') return staff.biometricStatus === 'registered';
    if (selectedFilter === 'Unregistered') return staff.biometricStatus !== 'registered';
    return true;
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── Subheader ──────────────────────── */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.sectionTitle}>Staff Directory</Text>
            <Text style={styles.subText}>{staffList.length} Faculty & Staff Members</Text>
          </View>

          <TouchableOpacity
            style={styles.addStaffBtn}
            activeOpacity={0.8}
            onPress={() => setShowAddModal(true)}
          >
            <UserPlus size={16} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={styles.addStaffBtnText}>Add Staff</Text>
          </TouchableOpacity>
        </View>

        {/* ── Search Bar ─────────────────────── */}
        <View style={styles.searchWrapper}>
          <Search size={18} color={DT.color.textMuted} strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, role, code, or wing..."
            placeholderTextColor={DT.color.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={16} color={DT.color.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* ── Wing Filter Chips ──────────────── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipsRow}>
          {filterChips.map((chip) => {
            const isActive = selectedFilter === chip.label;
            return (
              <TouchableOpacity
                key={chip.label}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setSelectedFilter(chip.label)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {chip.label} ({chip.count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ── Staff List ─────────────────────── */}
        <View style={styles.staffList}>
          {filteredStaff.map((staff) => {
            const isBioRegistered = staff.biometricStatus === 'registered';
            const isRevoked = staff.biometricStatus === 'revoked';

            return (
              <TouchableOpacity
                key={staff.id}
                style={[
                  styles.staffCard,
                  staff.id === selectedStaffId && styles.staffCardSelected,
                ]}
                onPress={() => onSelectStaff?.(staff)}
                activeOpacity={0.7}
              >
                <View style={[styles.avatarCircle, { backgroundColor: staff.avatarColor }]}>
                  <Text style={styles.avatarInitials}>
                    {staff.name
                      .replace('Dr. ', '')
                      .replace('Mrs. ', '')
                      .replace('Mr. ', '')
                      .replace('Ms. ', '')
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </Text>
                </View>

                <View style={styles.staffDetails}>
                  <View style={styles.staffTopLine}>
                    <Text style={styles.staffName}>{staff.name}</Text>
                    <View style={styles.badgesGroup}>
                      {/* Biometric Status Chip */}
                      <View
                        style={[
                          styles.bioBadge,
                          isBioRegistered
                            ? { backgroundColor: DT.color.successBg }
                            : isRevoked
                            ? { backgroundColor: DT.color.dangerBg }
                            : { backgroundColor: DT.color.surfaceDim },
                        ]}
                      >
                        <ShieldCheck
                          size={11}
                          color={isBioRegistered ? DT.color.success : isRevoked ? DT.color.danger : DT.color.textMuted}
                        />
                        <Text
                          style={[
                            styles.bioBadgeText,
                            {
                              color: isBioRegistered
                                ? DT.color.success
                                : isRevoked
                                ? DT.color.danger
                                : DT.color.textSecondary,
                            },
                          ]}
                        >
                          {isBioRegistered ? 'Face Registered' : isRevoked ? 'Revoked' : 'Not Registered'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Text style={styles.staffRole}>{staff.role}</Text>

                  <View style={styles.metaRow}>
                    <Text style={styles.codeText}>{staff.code}</Text>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.deptText}>{staff.dept}</Text>
                  </View>

                  {/* Register Face Action Button */}
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[
                        styles.faceActionBtn,
                        isBioRegistered ? styles.faceActionBtnSecondary : styles.faceActionBtnPrimary,
                      ]}
                      onPress={(e) => {
                        e.stopPropagation();
                        onRegisterFace?.(staff);
                      }}
                      activeOpacity={0.8}
                    >
                      <Camera
                        size={12}
                        color={isBioRegistered ? DT.color.primary : '#FFFFFF'}
                        strokeWidth={2.4}
                      />
                      <Text
                        style={[
                          styles.faceActionBtnText,
                          isBioRegistered ? { color: DT.color.primary } : { color: '#FFFFFF' },
                        ]}
                      >
                        {isBioRegistered ? 'Re-Register Face' : 'Register Face'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <ChevronRight size={18} color={DT.color.textMuted} strokeWidth={2} />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* ── Add Staff Modal ─────────────────── */}
      <Modal visible={showAddModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: maxModalWidth }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Staff Member</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)} activeOpacity={0.7}>
                <X size={20} color={DT.color.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Full Name</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Rameshwar Sharma"
                  placeholderTextColor={DT.color.textMuted}
                  value={newName}
                  onChangeText={setNewName}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Role & Designation</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. PGT Biology & Lab Incharge"
                  placeholderTextColor={DT.color.textMuted}
                  value={newRole}
                  onChangeText={setNewRole}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Department / Wing</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Senior Secondary Science"
                  placeholderTextColor={DT.color.textMuted}
                  value={newDept}
                  onChangeText={setNewDept}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Employee Code (Optional)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. SSP-2024-118"
                  placeholderTextColor={DT.color.textMuted}
                  value={newCode}
                  onChangeText={setNewCode}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelModalBtn}
                  onPress={() => setShowAddModal(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelModalBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.submitModalBtn}
                  onPress={handleCreateStaff}
                  activeOpacity={0.8}
                >
                  <Check size={16} color="#FFFFFF" strokeWidth={2.4} />
                  <Text style={styles.submitModalBtnText}>Save Staff Member</Text>
                </TouchableOpacity>
              </View>
            </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addStaffBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DT.color.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: DT.radius.md,
  },
  addStaffBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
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
  filterChipsRow: {
    gap: DT.spacing.xs,
    paddingBottom: DT.spacing.md,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: DT.radius.full,
    backgroundColor: DT.color.surface,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
  },
  chipActive: {
    backgroundColor: DT.color.primary,
    borderColor: DT.color.primary,
  },
  chipText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
    fontSize: 12,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  staffList: {
    gap: DT.spacing.sm,
  },
  staffCard: {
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
  staffCardSelected: {
    borderColor: DT.color.primary,
    backgroundColor: '#F0F4FF',
    borderWidth: 1.5,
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
  staffDetails: {
    flex: 1,
  },
  staffTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  staffName: {
    ...DT.font.labelMd,
    color: DT.color.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  badgesGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  bioBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: DT.radius.xs,
  },
  bioBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  staffRole: {
    ...DT.font.bodySm,
    color: DT.color.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  codeText: {
    ...DT.font.labelSm,
    color: DT.color.textMuted,
    fontSize: 11,
  },
  bulletDot: {
    color: DT.color.textMuted,
    fontSize: 10,
  },
  deptText: {
    ...DT.font.bodySm,
    color: DT.color.textMuted,
    fontSize: 11,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  faceActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: DT.radius.sm,
  },
  faceActionBtnPrimary: {
    backgroundColor: DT.color.primary,
  },
  faceActionBtnSecondary: {
    backgroundColor: DT.color.primaryLight,
    borderWidth: 1,
    borderColor: DT.color.primaryBorder,
  },
  faceActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: DT.spacing.lg,
  },
  modalCard: {
    backgroundColor: DT.color.surface,
    borderRadius: DT.radius.xl,
    padding: DT.spacing.lg,
    width: '100%',
    maxWidth: 480,
    ...DT.shadow.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: DT.spacing.md,
    paddingBottom: DT.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: DT.color.borderLight,
  },
  modalTitle: {
    ...DT.font.h3,
    color: DT.color.textPrimary,
  },
  modalBody: {
    gap: DT.spacing.sm,
  },
  modalField: {
    marginBottom: DT.spacing.xs,
  },
  modalLabel: {
    ...DT.font.labelSm,
    color: DT.color.textPrimary,
    marginBottom: 4,
    fontWeight: '600',
  },
  modalInput: {
    backgroundColor: DT.color.surfaceDim,
    borderWidth: 1,
    borderColor: DT.color.border,
    borderRadius: DT.radius.md,
    paddingHorizontal: DT.spacing.md,
    height: 44,
    ...DT.font.bodyMd,
    color: DT.color.textPrimary,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: DT.spacing.sm,
    marginTop: DT.spacing.md,
  },
  cancelModalBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: DT.radius.md,
    borderWidth: 1,
    borderColor: DT.color.border,
  },
  cancelModalBtnText: {
    ...DT.font.labelSm,
    color: DT.color.textSecondary,
  },
  submitModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DT.color.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: DT.radius.md,
  },
  submitModalBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
