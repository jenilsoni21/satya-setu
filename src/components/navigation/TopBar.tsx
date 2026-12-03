/**
 * TopBar — Responsive Institutional Header for Mobile, Tablet & Desktop
 *
 * Modern minimalist navigation bar:
 * • School branding with clean hierarchy
 * • Tablet & Desktop inline tab selector
 * • User profile name & quick sign-out action
 * • Max-width bounded on desktop screens
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { LogOut, User as UserIcon } from 'lucide-react-native';
import { DesignTokens as DT } from '@/constants/design-tokens';
import { useAuth } from '@/lib/AuthProvider';
import { useResponsive } from '@/hooks/useResponsive';

interface TopBarProps {
  title?: string;
  roleBadge?: string;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  tabletTabs?: { key: string; label: string }[];
  isDarkTheme?: boolean;
}

export default function TopBar({
  title,
  roleBadge,
  activeTab,
  onTabChange,
  tabletTabs,
  isDarkTheme = false,
}: TopBarProps) {
  const { isSmallMobile, isMobile, isTablet, isDesktop, isTabletOrDesktop, maxContentWidth, screenPadding } = useResponsive();
  const { profile, role, signOut } = useAuth();

  const getRoleLabel = () => {
    if (roleBadge) return roleBadge;
    switch (role) {
      case 'admin':
        return 'Admin';
      case 'registrar':
        return 'Gate Kiosk';
      case 'staff':
      default:
        return 'Faculty';
    }
  };

  const theme = isDarkTheme ? darkTheme : lightTheme;
  const userDisplayName = profile?.full_name?.split(' ')[0] ?? '';

  return (
    <View style={[styles.outerWrapper, theme.container]}>
      <View
        style={[
          styles.container,
          {
            maxWidth: maxContentWidth,
            paddingHorizontal: screenPadding,
          },
        ]}
      >
        {/* ── Left: School Brand & Crest ──────────────── */}
        <View style={styles.brandContainer}>
          <Image
            source={require('../../../assets/images/logo.png')}
            style={[styles.logo, isSmallMobile && styles.logoSmall]}
            resizeMode="contain"
          />
          <View style={styles.brandTextGroup}>
            <Text style={[styles.schoolTitle, theme.textPrimary]} numberOfLines={1}>
              {isTabletOrDesktop ? 'Shree Satya Prakash School' : 'Satya Setu'}
            </Text>
            <View style={styles.subRow}>
              <Text style={[styles.suiteSubtitle, theme.textSecondary]} numberOfLines={1}>
                {title ?? (isTabletOrDesktop ? 'Satya Setu Portal' : '')}
              </Text>
              <View style={[styles.roleBadge, theme.badgeBg]}>
                <Text style={[styles.roleBadgeText, theme.badgeText]}>
                  {getRoleLabel()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Center: Tablet & Desktop Inline Navigation Tabs ───── */}
        {isTabletOrDesktop && tabletTabs && onTabChange && (
          <View style={[styles.tabletNavPills, theme.tabPillsBg]}>
            {tabletTabs.map((t) => {
              const isActive = activeTab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[styles.tabletNavPill, isActive && theme.tabPillActive]}
                  onPress={() => onTabChange(t.key)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.tabletNavPillText,
                      isActive ? theme.tabPillTextActive : theme.tabPillTextInactive,
                    ]}
                    numberOfLines={1}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── Right: User Profile & Sign Out ──────────── */}
        <View style={styles.rightActions}>
          {isTabletOrDesktop && userDisplayName && (
            <View style={[styles.userChip, theme.userChipBg]}>
              <UserIcon size={13} color={isDarkTheme ? DT.color.accent : DT.color.primary} />
              <Text style={[styles.userChipText, theme.textPrimary]} numberOfLines={1}>
                {userDisplayName}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.signOutButton, theme.signOutBtn]}
            onPress={signOut}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <LogOut size={15} color={DT.color.danger} strokeWidth={2} />
            <Text style={styles.signOutLabel}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    width: '100%',
    alignItems: 'center',
    borderBottomWidth: 1,
    zIndex: 50,
  },
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DT.spacing.sm,
    flexShrink: 1,
  },
  logo: {
    width: 38,
    height: 38,
  },
  logoSmall: {
    width: 32,
    height: 32,
  },
  brandTextGroup: {
    justifyContent: 'center',
  },
  schoolTitle: {
    ...DT.font.labelLg,
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 1,
  },
  suiteSubtitle: {
    ...DT.font.labelSm,
    fontSize: 11,
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: DT.radius.full,
  },
  roleBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  tabletNavPills: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: DT.radius.full,
    gap: 2,
  },
  tabletNavPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: DT.radius.full,
  },
  tabletNavPillText: {
    ...DT.font.labelMd,
    fontSize: 12,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DT.spacing.sm,
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: DT.radius.full,
  },
  userChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: DT.radius.md,
  },
  signOutLabel: {
    ...DT.font.labelSm,
    color: DT.color.danger,
    fontSize: 11,
    fontWeight: '700',
  },
});

const lightTheme = StyleSheet.create({
  container: {
    backgroundColor: DT.color.surface,
    borderBottomColor: DT.color.borderLight,
  },
  textPrimary: {
    color: DT.color.textPrimary,
  },
  textSecondary: {
    color: DT.color.textSecondary,
  },
  badgeBg: {
    backgroundColor: DT.color.primaryLight,
  },
  badgeText: {
    color: DT.color.primary,
  },
  tabPillsBg: {
    backgroundColor: DT.color.background,
    borderWidth: 1,
    borderColor: DT.color.borderLight,
  },
  tabPillActive: {
    backgroundColor: DT.color.primary,
    ...DT.shadow.sm,
  },
  tabPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tabPillTextInactive: {
    color: DT.color.textSecondary,
    fontWeight: '500',
  },
  userChipBg: {
    backgroundColor: DT.color.primaryLight,
  },
  signOutBtn: {
    backgroundColor: DT.color.dangerBg,
  },
});

const darkTheme = StyleSheet.create({
  container: {
    backgroundColor: '#0F172A',
    borderBottomColor: '#1E293B',
  },
  textPrimary: {
    color: '#FFFFFF',
  },
  textSecondary: {
    color: '#94A3B8',
  },
  badgeBg: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  badgeText: {
    color: DT.color.accent,
  },
  tabPillsBg: {
    backgroundColor: '#1E293B',
  },
  tabPillActive: {
    backgroundColor: DT.color.accent,
  },
  tabPillTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  tabPillTextInactive: {
    color: '#94A3B8',
    fontWeight: '500',
  },
  userChipBg: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  signOutBtn: {
    backgroundColor: 'rgba(220, 38, 38, 0.15)',
  },
});
