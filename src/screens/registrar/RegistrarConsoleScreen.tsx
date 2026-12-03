/**
 * RegistrarConsoleScreen — Terminal Hardware Diagnostics & Kiosk System Controls
 *
 * Modern minimalist gate diagnostics:
 * • Terminal Sensor Array Status (Terminal A, B, C, Latency, FPS)
 * • Edge Offline Cache Sync status
 * • Clean hardware status indicators
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import {
  Cpu,
  Cloud,
  CheckCircle2,
  RefreshCw,
  Camera,
} from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';
import ResponsiveContainer from '@/components/responsive/ResponsiveContainer';

export default function RegistrarConsoleScreen() {
  const { isTabletOrDesktop } = useResponsive();
  const [livenessCheck, setLivenessCheck] = useState(true);
  const [autoIlluminator, setAutoIlluminator] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const handleForceSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1200);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer maxWidth={960}>
          {/* ── Subheader ──────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.sectionTitle}>Terminal Diagnostics</Text>
            <Text style={styles.subText}>Hardware sensors, edge sync & terminal health</Text>
          </View>

          {/* Responsive Layout: 2 columns on tablet/desktop, 1 column on mobile */}
          <View style={[styles.mainLayout, isTabletOrDesktop && styles.desktopLayout]}>
            {/* Left Column: Active Hardware Terminals */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Cpu size={16} color={DT.color.accent} />
                  <Text style={styles.cardTitle}>Terminal Sensor Status</Text>
                </View>

                {[
                  { name: 'Terminal Gate 01 (Main Kiosk)', spec: '60 FPS • Latency 42ms', status: 'Online' },
                  { name: 'Terminal Gate 02 (Staff Vestibule)', spec: '58 FPS • Latency 46ms', status: 'Online' },
                  { name: 'Terminal Standby Desk', spec: 'Manual Fallback', status: 'Standby' },
                ].map((t, idx) => (
                  <View key={idx} style={[styles.terminalRow, idx > 0 && styles.rowBorder]}>
                    <View style={styles.termInfo}>
                      <Text style={styles.termName}>{t.name}</Text>
                      <Text style={styles.termSpec}>{t.spec}</Text>
                    </View>
                    <View style={[styles.statusPill, t.status === 'Online' ? styles.statusOnline : styles.statusStandby]}>
                      <View style={[styles.statusDot, t.status === 'Online' ? { backgroundColor: '#64FFDA' } : { backgroundColor: DT.color.warning }]} />
                      <Text style={[styles.statusText, t.status === 'Online' ? { color: '#64FFDA' } : { color: DT.color.warning }]}>
                        {t.status}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Right Column: Database Sync & Sensor Calibration */}
            <View style={[styles.column, isTabletOrDesktop && styles.desktopColumn]}>
              {/* ── Edge Cache & PostgreSQL Sync ─────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Cloud size={16} color="#60A5FA" />
                  <Text style={styles.cardTitle}>Local PostgreSQL Sync</Text>
                </View>

                <View style={styles.cacheRow}>
                  <View style={styles.cacheInfo}>
                    <Text style={styles.cacheTitle}>PostgreSQL 16 Connected</Text>
                    <Text style={styles.cacheSub}>Local biometric engine on port 5433</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.syncBtn}
                    onPress={handleForceSync}
                    disabled={isSyncing}
                    activeOpacity={0.8}
                  >
                    <RefreshCw size={13} color="#0B132B" strokeWidth={2.2} />
                    <Text style={styles.syncBtnText}>{isSyncing ? 'Syncing...' : 'Sync Now'}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* ── Calibration Toggles ─────────────── */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Camera size={16} color={DT.color.accent} />
                  <Text style={styles.cardTitle}>Sensor Calibration</Text>
                </View>

                <View style={styles.toggleRow}>
                  <View style={styles.toggleTextGroup}>
                    <Text style={styles.toggleTitle}>Anti-Spoofing Liveness</Text>
                    <Text style={styles.toggleSub}>Dynamic challenge for natural presence</Text>
                  </View>
                  <Switch
                    value={livenessCheck}
                    onValueChange={setLivenessCheck}
                    trackColor={{ true: DT.color.accent, false: '#1D3557' }}
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.toggleRow}>
                  <View style={styles.toggleTextGroup}>
                    <Text style={styles.toggleTitle}>Auto-Illumination</Text>
                    <Text style={styles.toggleSub}>Activate floodlight when ambient lux is low</Text>
                  </View>
                  <Switch
                    value={autoIlluminator}
                    onValueChange={setAutoIlluminator}
                    trackColor={{ true: DT.color.accent, false: '#1D3557' }}
                  />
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
  card: {
    backgroundColor: '#0b1c30',
    borderRadius: DT.radius.lg,
    padding: DT.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: DT.spacing.md,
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
    alignItems: 'center',
    gap: 8,
    marginBottom: DT.spacing.md,
    paddingBottom: DT.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  cardTitle: {
    ...DT.font.h4,
    color: '#FFFFFF',
  },
  terminalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: DT.spacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  termInfo: {
    flex: 1,
  },
  termName: {
    ...DT.font.labelMd,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  termSpec: {
    ...DT.font.bodySm,
    color: '#8892B0',
    fontSize: 11,
    marginTop: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: DT.radius.xs,
  },
  statusOnline: {
    backgroundColor: 'rgba(100, 255, 218, 0.15)',
  },
  statusStandby: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    ...DT.font.labelSm,
    fontSize: 10,
    fontWeight: '700',
  },
  cacheRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cacheInfo: {
    flex: 1,
  },
  cacheTitle: {
    ...DT.font.labelMd,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  cacheSub: {
    ...DT.font.bodySm,
    color: '#8892B0',
    fontSize: 11,
    marginTop: 1,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DT.color.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: DT.radius.md,
  },
  syncBtnText: {
    color: '#0B132B',
    fontSize: 11,
    fontWeight: '800',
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
    color: '#FFFFFF',
    fontWeight: '600',
  },
  toggleSub: {
    ...DT.font.bodySm,
    color: '#8892B0',
    fontSize: 11,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: DT.spacing.sm,
  },
});
