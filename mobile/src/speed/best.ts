import { BEST_DISTANCES_M, MAX_GAP_MS } from '@/constants/best-speed';
import { MAX_SPEED_KN, MS_TO_KN } from '@/constants/speed-filter';

import type { KeptFix } from './filter';

/** The positions and the accuracy play no part (ADR 0007). */
export type SpeedPoint = Pick<KeptFix, 'speed' | 'timestamp'>;

export type BestDistance = (typeof BEST_DISTANCES_M)[number];

/** Best average speed over each reference distance in knots, null until that distance is covered. */
export type BestSpeeds = Readonly<Record<BestDistance, number | null>>;

type RunPoint = SpeedPoint & {
  /** Distance since the start of the run, in meters. */
  distance: number;
};

export type BestState = {
  /** The end of the current run without a gap, oldest first. */
  run: readonly RunPoint[];
  bests: BestSpeeds;
};

export const noBestSpeeds: BestSpeeds = { 100: null, 500: null, 1000: null, 1852: null };

export const initialBestState: BestState = { run: [], bests: noBestSpeeds };

/** Longest distance between two fixes of a run, in meters. */
const MAX_STEP_M = ((MAX_SPEED_KN / MS_TO_KN) * MAX_GAP_MS) / 1000;

/**
 * Stretches longer than this never have to be tested: they split into two stretches that both cover
 * the longest reference distance, and one of the two is at least as fast as the whole.
 */
const MAX_STRETCH_M = 2 * Math.max(...BEST_DISTANCES_M) + MAX_STEP_M;

/** Bests including every stretch that ends at the last point of the run. */
function improve(bests: BestSpeeds, run: readonly RunPoint[], end: RunPoint): BestSpeeds {
  const next: Record<BestDistance, number | null> = { ...bests };
  let improved = false;

  for (const start of run) {
    const meters = end.distance - start.distance;
    if (meters < BEST_DISTANCES_M[0]) {
      break;
    }
    const speedKn = (meters / ((end.timestamp - start.timestamp) / 1000)) * MS_TO_KN;
    for (const distance of BEST_DISTANCES_M) {
      if (meters >= distance && speedKn > (next[distance] ?? 0)) {
        next[distance] = speedKn;
        improved = true;
      }
    }
  }

  return improved ? next : bests;
}

/**
 * Adds a fix kept by the filter, before the median, which flattens the peaks. Fixes must come in order.
 *
 * The best over a distance D is the highest `distance / duration` of the stretches that cover at least D
 * without a gap. The distance is the integral of the Doppler speed, not the distance between positions.
 */
export function addFix(state: BestState, { speed, timestamp }: SpeedPoint): BestState {
  const last = state.run.at(-1);
  if (last === undefined || timestamp - last.timestamp > MAX_GAP_MS) {
    return { run: [{ speed, timestamp, distance: 0 }], bests: state.bests };
  }

  const step = ((last.speed + speed) / 2) * ((timestamp - last.timestamp) / 1000);
  const end = { speed, timestamp, distance: last.distance + step };
  const run = state.run.filter((point) => end.distance - point.distance <= MAX_STRETCH_M);
  run.push(end);

  return { run, bests: improve(state.bests, run, end) };
}
