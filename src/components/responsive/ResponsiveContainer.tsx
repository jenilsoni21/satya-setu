/**
 * ResponsiveContainer — Max-width bounded and centered container.
 * Constrains layout on tablets and desktop monitors to avoid horizontal stretching.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';

interface ResponsiveContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
  maxWidth?: number;
}

export default function ResponsiveContainer({
  children,
  style,
  fullWidth = false,
  maxWidth,
}: ResponsiveContainerProps) {
  const { maxContentWidth, screenPadding, isTabletOrDesktop } = useResponsive();

  const targetMaxWidth = maxWidth ?? maxContentWidth;

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.inner,
          !fullWidth && {
            maxWidth: targetMaxWidth,
            paddingHorizontal: screenPadding,
          },
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    alignItems: 'center',
    flex: 1,
  },
  inner: {
    width: '100%',
    flex: 1,
  },
});

