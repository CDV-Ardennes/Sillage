/** The sports of the FIT format, and those of Garmin, that have a name in the app. The others are « Autre sport ». */
const NAMED_SPORTS = [
  'sailing',
  'windsurfing',
  'kitesurfing',
  'wind_kite_surfing',
  'boating',
  'surfing',
  'stand_up_paddleboarding',
  'kayaking',
  'rowing',
  'swimming',
  'running',
  'walking',
  'hiking',
  'cycling',
  'multisport',
] as const;

export type SportName = (typeof NAMED_SPORTS)[number] | 'unknown' | 'other';

export function toSportName(sport: string | null): SportName {
  if (sport === null || sport === 'generic') {
    return 'unknown';
  }

  return NAMED_SPORTS.find((name) => name === sport) ?? 'other';
}
