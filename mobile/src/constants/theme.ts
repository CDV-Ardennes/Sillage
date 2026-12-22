import '@/global.css';

import { Platform } from 'react-native';

/**
 * One daylight look on every system, with no dark version (ADR 0006): the app is read in full sun.
 * Each flag color has one job.
 */
export const Colors = {
  /** The ground of the screens that measure. */
  blue: '#0B3FA8',
  /** The live value, and the controls on the blue ground. */
  white: '#FFFFFF',
  whitePressed: '#D3DDF3',
  /** The best result, and nothing else. */
  yellow: '#FFD200',
  /** Stopping, and nothing else. */
  red: '#D7182A',
  redPressed: '#A90F1E',
  ink: '#0A0A0A',

  // Colors of the Expo starter, still used by the Explorer tab.
  text: '#000000',
  background: '#ffffff',
  backgroundElement: '#F0F0F3',
  backgroundSelected: '#E0E1E6',
  textSecondary: '#60646C',
} as const;

export type ThemeColor = keyof typeof Colors;

/** Lexend, loaded in the root layout. Each weight is its own family: don't add `fontWeight`. */
export const Lexend = {
  semiBold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const MaxContentWidth = 800;
/** Widest column of the speed screen, on tablets and web. */
export const MaxFieldWidth = 560;
