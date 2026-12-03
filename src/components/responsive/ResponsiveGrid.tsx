/**
 * ResponsiveGrid — Flexible multi-column grid layout.
 * Automatically distributes children into columns based on screen width or explicit props.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';

interface ResponsiveGridProps {
  children: React.ReactNode;
  columns?: number;
  columnsMobile?: number;
  columnsTablet?: number;
  columnsDesktop?: number;
  spacing?: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

export default function ResponsiveGrid({
  children,
  columns,
  columnsMobile = 1,
  columnsTablet = 2,
  columnsDesktop = 4,
  spacing,
  gap,
  style,
}: ResponsiveGridProps) {
  const { isMobile, isTablet, gutter } = useResponsive();

  const activeGap = gap ?? spacing ?? gutter;
  const activeColumns = columns ?? (isMobile ? columnsMobile : isTablet ? columnsTablet : columnsDesktop);

  // Render children into wrapped items with exact calculated percentage width
  const childArray = React.Children.toArray(children);
  const itemWidthPercent = `${100 / activeColumns}%`;

  return (
    <View style={[styles.grid, { margin: -activeGap / 2 }, style]}>
      {childArray.map((child, index) => (
        <View
          key={index}
          style={{
            width: itemWidthPercent as any,
            padding: activeGap / 2,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },
});
