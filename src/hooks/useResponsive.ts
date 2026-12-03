/**
 * useResponsive — Reactive Screen & Layout Hook
 *
 * Provides reactive dimensions, device category classification,
 * orientation detection, responsive padding, and adaptive sizing helpers.
 */

import { useWindowDimensions, PixelRatio } from 'react-native';
import { useSafeAreaInsets, EdgeInsets } from 'react-native-safe-area-context';
import { Breakpoints, LayoutBounds, ResponsiveSpacing } from '@/constants/responsive';

export interface ResponsiveValues<T> {
  smallMobile?: T;
  mobile: T;
  tablet?: T;
  desktop?: T;
  landscape?: T;
}

export function useResponsive() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallMobile = width < Breakpoints.smallMobile;
  const isMobile = width < Breakpoints.mobile;
  const isTablet = width >= Breakpoints.mobile && width < Breakpoints.tablet;
  const isDesktop = width >= Breakpoints.tablet;
  const isTabletOrDesktop = width >= Breakpoints.mobile;

  const isLandscape = width > height;
  const isPortrait = height >= width;

  // Responsive screen padding based on device class
  const screenPadding = isSmallMobile
    ? ResponsiveSpacing.smallMobile.screenPadding
    : isMobile
    ? ResponsiveSpacing.mobile.screenPadding
    : isTablet
    ? ResponsiveSpacing.tablet.screenPadding
    : ResponsiveSpacing.desktop.screenPadding;

  const cardPadding = isSmallMobile
    ? ResponsiveSpacing.smallMobile.cardPadding
    : isMobile
    ? ResponsiveSpacing.mobile.cardPadding
    : isTablet
    ? ResponsiveSpacing.tablet.cardPadding
    : ResponsiveSpacing.desktop.cardPadding;

  const gutter = isSmallMobile
    ? ResponsiveSpacing.smallMobile.gutter
    : isMobile
    ? ResponsiveSpacing.mobile.gutter
    : isTablet
    ? ResponsiveSpacing.tablet.gutter
    : ResponsiveSpacing.desktop.gutter;

  // Container width constrained to max content bounds
  const containerWidth = Math.min(width, LayoutBounds.maxContentWidth);

  /**
   * Helper to resolve a value based on active device tier.
   */
  const responsiveValue = <T>(values: ResponsiveValues<T>): T => {
    if (isLandscape && values.landscape !== undefined && !isMobile) {
      return values.landscape;
    }
    if (isDesktop && values.desktop !== undefined) {
      return values.desktop;
    }
    if (isTablet && values.tablet !== undefined) {
      return values.tablet;
    }
    if (isSmallMobile && values.smallMobile !== undefined) {
      return values.smallMobile;
    }
    return values.mobile;
  };

  /**
   * Clamps font sizes within readable bounds and respects OS accessibility scaling.
   */
  const clampedFontSize = (baseSize: number, minSize?: number, maxSize?: number): number => {
    const min = minSize ?? baseSize * 0.85;
    const max = maxSize ?? baseSize * 1.35;
    const scaled = baseSize * Math.min(fontScale, 1.25);
    return Math.max(min, Math.min(max, Math.round(scaled)));
  };

  /**
   * Responsive Camera Scanning Frame Dimensions.
   * Ensures the optical face oval never overflows small screens or landscape tablets.
   */
  const getCameraFrameDimensions = () => {
    if (isLandscape) {
      // In landscape, height is constrained
      const frameHeight = Math.min(height * 0.55, 260);
      const frameWidth = frameHeight * 0.82;
      return {
        frameWidth: Math.round(frameWidth),
        frameHeight: Math.round(frameHeight),
        ovalWidth: Math.round(frameWidth * 0.8),
        ovalHeight: Math.round(frameHeight * 0.82),
      };
    }

    // In portrait, scale by screen width and height
    const maxAllowedWidth = isSmallMobile ? width * 0.65 : Math.min(width * 0.62, 250);
    const maxAllowedHeight = isSmallMobile ? height * 0.36 : Math.min(height * 0.40, 290);
    const frameWidth = Math.min(maxAllowedWidth, maxAllowedHeight * 0.82);
    const frameHeight = frameWidth / 0.82;

    return {
      frameWidth: Math.round(frameWidth),
      frameHeight: Math.round(frameHeight),
      ovalWidth: Math.round(frameWidth * 0.82),
      ovalHeight: Math.round(frameHeight * 0.84),
    };
  };

  /**
   * Calculate column count for responsive grids based on minimum card width.
   */
  const getGridColumns = (minItemWidth: number = 280): number => {
    const availableWidth = containerWidth - screenPadding * 2;
    const cols = Math.floor(availableWidth / minItemWidth);
    return Math.max(1, Math.min(cols, 4));
  };

  return {
    width,
    height,
    fontScale,
    insets,
    isSmallMobile,
    isMobile,
    isTablet,
    isDesktop,
    isTabletOrDesktop,
    isLandscape,
    isPortrait,
    screenPadding,
    cardPadding,
    gutter,
    containerWidth,
    maxContentWidth: LayoutBounds.maxContentWidth,
    maxFormWidth: LayoutBounds.maxFormWidth,
    maxCardWidth: LayoutBounds.maxCardWidth,
    maxModalWidth: LayoutBounds.maxModalWidth,
    responsiveValue,
    clampedFontSize,
    cameraFrameSize: getCameraFrameDimensions(),
    getGridColumns,
  };
}

