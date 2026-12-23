/** What the sailor reads: knots and nautical miles, or km/h and kilometers (ADR 0032). */
export const UNITS = ['nautical', 'metric'] as const;

export type Units = (typeof UNITS)[number];

export const DEFAULT_UNITS: Units = 'nautical';
