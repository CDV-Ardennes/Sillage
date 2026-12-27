import '@/global.css';

/**
 * One daylight look on every system, with no dark version (ADR 0006): the app is read in full sun.
 * Each flag color has one job.
 */
export const Colors = {
  /** The ground of the screens, and the actions on a white block. */
  blue: '#0B3FA8',
  /** What waits on the blue ground: the choices, the controls, a field without a measurement. */
  blueDeep: '#082F82',
  blueDeepPressed: '#06235F',
  /** The line between two rows on `blueDeep`. */
  blueLine: '#2A50A0',
  /** The secondary text on `blueDeep`. */
  blueMist: '#C9D6F5',
  /** The quiet actions on a white block, and the line of the sailor in the rankings. */
  blueSoft: '#E6ECFA',
  blueSoftPressed: '#D3DDF3',
  /** The live value, the content to read, the selected choice and the main action. */
  white: '#FFFFFF',
  whitePressed: '#D3DDF3',
  /** The line between two rows of a white block. */
  whiteLine: '#D9E1F2',
  /** The best result, and nothing else. */
  yellow: '#FFD200',
  /** The best results of the past sessions. */
  yellowSoft: '#FFF1AE',
  /** The secondary text on the two yellows. */
  yellowInk: '#5A4600',
  /** Stopping, and nothing else. */
  red: '#D7182A',
  redPressed: '#A90F1E',
  ink: '#0B1B3F',
  /** The secondary text on white: a date, a unit, a club. */
  slate: '#45547A',
} as const;

/** Lexend, loaded in the root layout. Each weight is its own family: don't add `fontWeight`. */
export const Lexend = {
  /** The secondary texts and the explanations. */
  medium: 'Lexend_500Medium',
  semiBold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
} as const;

function rounded(borderRadius: number) {
  return { borderRadius, borderCurve: 'continuous' } as const;
}

/** The corners: the larger the block, the rounder. */
export const Rounded = {
  /** The large block of a screen. */
  field: rounded(28),
  /** The main action. */
  action: rounded(26),
  /** A white block in a column. */
  block: rounded(24),
  /** A button in a block, a cell, a group of rows, a text field. */
  control: rounded(18),
  /** A cell inside a control. */
  cell: rounded(14),
  box: rounded(10),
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

/** Between the edges of the screen and the column. */
export const Gutter = 20;

/** Widest column of the speed screen, on tablets and web. */
export const MaxFieldWidth = 560;
