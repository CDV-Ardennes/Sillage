import {
  MAX_ACCELERATION_MS2,
  MAX_ACCURACY_M,
  MAX_FIX_AGE_MS,
  MAX_SPEED_KN,
  MEDIAN_WINDOW,
  MS_TO_KN,
} from '@/constants/speed-filter';

/** A GPS fix, as received from the location provider. */
export type Fix = {
  /** Speed over ground in m/s (GPS Doppler), null when unknown. */
  speed: number | null;
  /** Horizontal accuracy in meters, null when unknown. */
  accuracy: number | null;
  /** Milliseconds since epoch. */
  timestamp: number;
};

export type KeptFix = {
  speed: number;
  /** Null only for a recorded fix: many watches don't write it. */
  accuracy: number | null;
  timestamp: number;
};

export type FilterState = {
  /** Last kept fixes, oldest first, at most `MEDIAN_WINDOW`. */
  kept: readonly KeptFix[];
};

export type RejectReason =
  'no-speed' | 'inaccurate' | 'too-fast' | 'out-of-order' | 'stale' | 'acceleration';

export type FilterResult = {
  state: FilterState;
  rejected: RejectReason | null;
};

export const initialFilterState: FilterState = { kept: [] };

function rejectReason(
  state: FilterState,
  { speed, accuracy, timestamp }: KeptFix,
  now: number | null,
): RejectReason | null {
  if (speed < 0) {
    return 'no-speed';
  }
  if (accuracy !== null && accuracy > MAX_ACCURACY_M) {
    return 'inaccurate';
  }
  if (speed * MS_TO_KN > MAX_SPEED_KN) {
    return 'too-fast';
  }

  const last = state.kept.at(-1);
  if (last !== undefined && timestamp <= last.timestamp) {
    return 'out-of-order';
  }
  if (now !== null && now - timestamp > MAX_FIX_AGE_MS) {
    return 'stale';
  }
  if (last !== undefined) {
    const elapsedS = (timestamp - last.timestamp) / 1000;
    if (Math.abs(speed - last.speed) / elapsedS > MAX_ACCELERATION_MS2) {
      return 'acceleration';
    }
  }

  return null;
}

/** `now` is null for a recorded fix, which has no age. */
function keepOrDrop(state: FilterState, fix: KeptFix, now: number | null): FilterResult {
  const rejected = rejectReason(state, fix, now);
  if (rejected !== null) {
    return { state, rejected };
  }

  return { state: { kept: [...state.kept, fix].slice(-MEDIAN_WINDOW) }, rejected: null };
}

/**
 * Keeps or drops a fix. `now` is the current time in milliseconds since epoch.
 * A dropped fix leaves the state unchanged (same object).
 */
export function filterFix(state: FilterState, fix: Fix, now: number): FilterResult {
  const { speed, accuracy, timestamp } = fix;
  if (speed === null) {
    return { state, rejected: 'no-speed' };
  }
  if (accuracy === null) {
    return { state, rejected: 'inaccurate' };
  }

  return keepOrDrop(state, { speed, accuracy, timestamp }, now);
}

/** The same rules for a fix read in a file (ADR 0027), without its age, and with an accuracy that can be unknown. */
export function filterRecordedFix(state: FilterState, fix: KeptFix): FilterResult {
  const { speed, accuracy, timestamp } = fix;

  return keepOrDrop(state, { speed, accuracy, timestamp }, null);
}

/** Moving median of the kept fixes, in knots. Null before the first kept fix. */
export function filteredSpeedKn(state: FilterState): number | null {
  if (state.kept.length === 0) {
    return null;
  }

  const speeds = state.kept.map((fix) => fix.speed).sort((a, b) => a - b);
  const middle = Math.floor(speeds.length / 2);
  const median =
    speeds.length % 2 === 1 ? speeds[middle] : (speeds[middle - 1] + speeds[middle]) / 2;

  return median * MS_TO_KN;
}

/** Timestamp of the last kept fix, null before the first one. */
export function lastKeptAt(state: FilterState): number | null {
  return state.kept.at(-1)?.timestamp ?? null;
}
