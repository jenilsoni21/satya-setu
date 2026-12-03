/**
 * Responsive Design System Constants & Breakpoints for Satya Setu.
 * Defines standard layout thresholds, maximum content bounds, and adaptive spacing.
 */

export const Breakpoints = {
  smallMobile: 380,  // e.g. iPhone SE, 320–360dp phones
  mobile: 600,       // Standard phones (<600dp)
  tablet: 1024,      // Tablets & foldable unfolded screens (600dp - 1023dp)
  desktop: 1440,     // Laptops & desktop displays (>=1024dp)
} as const;

export const LayoutBounds = {
  maxContentWidth: 1240, // Prevents extreme stretching on wide monitors
  maxCardWidth: 640,     // Maximum width for single focused cards (e.g. login, check-in hero)
  maxFormWidth: 540,     // Comfortable max-width for forms and input groups
  maxModalWidth: 560,    // Centered modal dialog max-width on tablet/desktop
} as const;

export const ResponsiveSpacing = {
  smallMobile: {
    screenPadding: 12,
    cardPadding: 12,
    gutter: 8,
    headerGap: 8,
  },
  mobile: {
    screenPadding: 16,
    cardPadding: 16,
    gutter: 12,
    headerGap: 12,
  },
  tablet: {
    screenPadding: 24,
    cardPadding: 20,
    gutter: 16,
    headerGap: 16,
  },
  desktop: {
    screenPadding: 32,
    cardPadding: 24,
    gutter: 20,
    headerGap: 20,
  },
} as const;

