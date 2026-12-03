/**
 * ResponsiveSplitView — Adaptive Master-Detail Layout.
 * On tablets & desktop: Displays master pane (left) and detail pane (right) side-by-side.
 * On mobile (<600dp): Renders master or detail full-screen with back navigation support.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';
import { DesignTokens as DT } from '@/constants/design-tokens';

interface ResponsiveSplitViewProps {
  master: React.ReactNode;
  detail: React.ReactNode;
  isDetailActive?: boolean;
  masterWidthPercentage?: number; // e.g. 38 for 38% master, 62% detail
  style?: StyleProp<ViewStyle>;
}

export default function ResponsiveSplitView({
  master,
  detail,
  isDetailActive = false,
  masterWidthPercentage = 38,
  style,
}: ResponsiveSplitViewProps) {
  const { isTabletOrDesktop, gutter } = useResponsive();

  if (!isTabletOrDesktop) {
    // Mobile mode: show either master or detail
    return <View style={[styles.mobileContainer, style]}>{isDetailActive ? detail : master}</View>;
  }

  // Tablet & Desktop mode: side-by-side master-detail
  const masterFlex = masterWidthPercentage / 100;
  const detailFlex = 1 - masterFlex;

  return (
    <View style={[styles.splitRoot, style]}>
      {/* Master Pane */}
      <View style={[styles.masterPane, { flex: masterFlex, marginRight: gutter }]}>
        {master}
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Detail Pane */}
      <View style={[styles.detailPane, { flex: detailFlex, marginLeft: gutter }]}>
        {detail}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mobileContainer: {
    flex: 1,
    width: '100%',
  },
  splitRoot: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
  },
  masterPane: {
    height: '100%',
    overflow: 'hidden',
  },
  divider: {
    width: 1,
    backgroundColor: DT.color.borderLight,
    height: '100%',
  },
  detailPane: {
    height: '100%',
    overflow: 'hidden',
  },
});

