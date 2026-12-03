/**
 * BottomBar — Responsive Institutional Bottom Navigation Bar
 *
 * Displays a tactile navigation bar:
 * • Vector icons with active status pill/dot
 * • Safe area bottom insets
 * • Support for notification badges
 * • Support for light (Admin/Staff) and dark (Registrar Kiosk) themes
 * • Hidden or docked on wide tablet & desktop screens where TopBar tabs handle navigation
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useResponsive } from '@/hooks/useResponsive';

export interface TabItem {
  key: string;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  badge?: string | number;
}

interface BottomBarProps {
  tabs: TabItem[];
  activeTab: string;
  onTabPress: (tabKey: string) => void;
  isDarkTheme?: boolean;
}

export default function BottomBar({
  tabs,
  activeTab,
  onTabPress,
  isDarkTheme = false,
}: BottomBarProps) {
  const insets = useSafeAreaInsets();
  const { isDesktop, isTablet, isSmallMobile, maxContentWidth } = useResponsive();
  const themeStyles = isDarkTheme ? darkStyles : lightStyles;

  // On wide desktop screens where TopBar tabs are active, hide redundant bottom bar to maximize workspace
  if (isDesktop) {
    return null;
  }

  return (
    <View
      style={[
        styles.outerContainer,
        themeStyles.container,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      <View style={[styles.tabsRow, { maxWidth: maxContentWidth }]}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          const TabIcon = tab.Icon;
          const iconColor = isActive
            ? isDarkTheme
              ? DT.color.accent
              : DT.color.primary
            : isDarkTheme
            ? '#64748B'
            : DT.color.textMuted;

          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabButton, isSmallMobile && styles.tabButtonSmall]}
              onPress={() => onTabPress(tab.key)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.iconWrapper,
                  isActive && (isDarkTheme ? darkStyles.iconWrapperActive : lightStyles.iconWrapperActive),
                ]}
              >
                <TabIcon size={isSmallMobile ? 18 : 20} color={iconColor} strokeWidth={isActive ? 2.4 : 1.8} />
                {tab.badge !== undefined && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{tab.badge}</Text>
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  isSmallMobile && styles.tabLabelSmall,
                  isActive
                    ? isDarkTheme
                      ? darkStyles.tabLabelActive
                      : lightStyles.tabLabelActive
                    : isDarkTheme
                    ? darkStyles.tabLabelInactive
                    : lightStyles.tabLabelInactive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    width: '100%',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tabsRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    minHeight: 44, // Touch target guideline
  },
  tabButtonSmall: {
    minHeight: 40,
  },
  iconWrapper: {
    width: 38,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 2,
  },
  tabLabel: {
    ...DT.font.labelSm,
    fontSize: 10,
    marginTop: 1,
  },
  tabLabelSmall: {
    fontSize: 9,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 2,
    backgroundColor: DT.color.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});

const lightStyles = StyleSheet.create({
  container: {
    backgroundColor: DT.color.surface,
    borderTopColor: DT.color.borderLight,
  },
  iconWrapperActive: {
    backgroundColor: DT.color.primaryLight,
  },
  tabLabelActive: {
    color: DT.color.primary,
    fontWeight: '700',
  },
  tabLabelInactive: {
    color: DT.color.textMuted,
    fontWeight: '500',
  },
});

const darkStyles = StyleSheet.create({
  container: {
    backgroundColor: '#0F172A',
    borderTopColor: '#1E293B',
  },
  iconWrapperActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  tabLabelActive: {
    color: DT.color.accent,
    fontWeight: '700',
  },
  tabLabelInactive: {
    color: '#64748B',
    fontWeight: '500',
  },
});
