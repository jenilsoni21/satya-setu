/**
 * AdminPanelNavigator — Persistent Navigation Shell for Admin Panel
 *
 * Provides:
 * • TopBar for Mobile & Tablet (Responsive)
 * • Persistent BottomBar with 5 core tabs:
 *   [ Dashboard | Staff | Attendance | Reports | Settings ]
 * • Drill-down from Staff Directory to Staff Profile & Heatmap
 * • Direct launch to FaceRegistrationScreen for facial biometrics enrollment
 */

import React, { useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  FileSpreadsheet,
  Settings,
  UserCheck,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import TopBar from '@/components/navigation/TopBar';
import BottomBar, { TabItem } from '@/components/navigation/BottomBar';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveSplitView from '@/components/responsive/ResponsiveSplitView';

// Screens
import AdminDashboard from './AdminDashboard';
import AdminStaffDirectory, { StaffCardData } from './AdminStaffDirectory';
import AdminPunchLogs from './AdminPunchLogs';
import AdminPerformanceReports from './AdminPerformanceReports';
import AdminStaffProfileHeatmap from './AdminStaffProfileHeatmap';
import AdminSettingsScreen from './AdminSettingsScreen';
import FaceRegistrationScreen from './FaceRegistrationScreen';

type AdminTab = 'dashboard' | 'staff' | 'attendance' | 'reports' | 'settings';

export default function AdminPanelNavigator() {
  const { isTabletOrDesktop, gutter } = useResponsive();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [selectedStaff, setSelectedStaff] = useState<StaffCardData | null>(null);
  const [registeringStaff, setRegisteringStaff] = useState<StaffCardData | null>(null);

  const tabs: TabItem[] = [
    { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { key: 'staff', label: 'Staff', Icon: Users },
    { key: 'attendance', label: 'Attendance', Icon: ClipboardCheck },
    { key: 'reports', label: 'Reports', Icon: FileSpreadsheet },
    { key: 'settings', label: 'Settings', Icon: Settings },
  ];

  const tabletTabs = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'staff', label: 'Staff Directory' },
    { key: 'attendance', label: 'Attendance' },
    { key: 'reports', label: 'Appraisal Hub' },
    { key: 'settings', label: 'Settings' },
  ];

  const handleTabChange = (key: string) => {
    setActiveTab(key as AdminTab);
    setSelectedStaff(null);
    setRegisteringStaff(null);
  };

  // If currently enrolling face biometrics for a staff member
  if (registeringStaff) {
    return (
      <FaceRegistrationScreen
        staffId={registeringStaff.id}
        staffName={registeringStaff.name}
        employeeCode={registeringStaff.code}
        role={registeringStaff.role}
        department={registeringStaff.dept}
        onBack={() => setRegisteringStaff(null)}
        onRegistrationComplete={() => {
          setRegisteringStaff(null);
        }}
      />
    );
  }

  const renderActiveScreen = () => {
    if (activeTab === 'staff') {
      const masterView = (
        <AdminStaffDirectory
          selectedStaffId={selectedStaff?.id}
          onSelectStaff={(s) => setSelectedStaff(s)}
          onRegisterFace={(s) => setRegisteringStaff(s)}
        />
      );

      const detailView = selectedStaff ? (
        <AdminStaffProfileHeatmap
          staffId={selectedStaff.id}
          staffName={selectedStaff.name}
          role={selectedStaff.role}
          code={selectedStaff.code}
          dept={selectedStaff.dept}
          isSplitView={isTabletOrDesktop}
          onBack={() => setSelectedStaff(null)}
          onRegisterFace={() => setRegisteringStaff(selectedStaff)}
        />
      ) : (
        <View style={styles.emptyDetailContainer}>
          <View style={styles.emptyDetailCard}>
            <View style={styles.emptyIconCircle}>
              <UserCheck size={36} color={DT.color.primary} />
            </View>
            <Text style={styles.emptyDetailTitle}>Select Staff Member</Text>
            <Text style={styles.emptyDetailSubtitle}>
              Choose an educator or staff member from the directory to inspect their biometric status, monthly attendance heatmap, and appraisal performance records.
            </Text>
          </View>
        </View>
      );

      return (
        <ResponsiveSplitView
          master={masterView}
          detail={detailView}
          isDetailActive={!!selectedStaff}
          masterWidthPercentage={38}
        />
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'attendance':
        return <AdminPunchLogs />;
      case 'reports':
        return <AdminPerformanceReports />;
      case 'settings':
        return <AdminSettingsScreen />;
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Persistent TopBar ──── */}
      <TopBar
        title="Admin Control Desk"
        roleBadge="ADMIN"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        tabletTabs={tabletTabs}
      />

      {/* ── Active Screen Content ──────────────── */}
      <View style={styles.screenContainer}>{renderActiveScreen()}</View>

      {/* ── Persistent BottomBar ────────────────── */}
      <BottomBar
        tabs={tabs}
        activeTab={activeTab}
        onTabPress={handleTabChange}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: DT.color.background,
  },
  screenContainer: {
    flex: 1,
  },
  emptyDetailContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: DT.color.surface,
  },
  emptyDetailCard: {
    alignItems: 'center',
    maxWidth: 420,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyDetailTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DT.color.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDetailSubtitle: {
    fontSize: 14,
    color: DT.color.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
