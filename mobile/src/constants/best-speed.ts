/** Constants of the best average speeds (`src/speed/best.ts`). See ADR 0007. */

/** Reference distances, in meters. The last one is 1 NM. */
export const BEST_DISTANCES_M = [100, 500, 1000, 1852] as const;

/**
 * Two kept fixes further apart than this, in milliseconds, don't belong to the same run.
 * Garmin watches with Smart Recording keep a point every 1 to 10 s, seldom more.
 */
export const MAX_GAP_MS = 10_000;
