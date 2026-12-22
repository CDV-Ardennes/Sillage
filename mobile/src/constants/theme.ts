import '@/global.css';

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
} as const;

/** Lexend, loaded in the root layout. Each weight is its own family: don't add `fontWeight`. */
export const Lexend = {
  semiBold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Widest column of the speed screen, on tablets and web. */
export const MaxFieldWidth = 560;
