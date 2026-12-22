/** Constants of the best average speeds (`src/speed/best.ts`). See ADR 0007. */

/** Reference distances, in meters. The last one is 1 NM. */
export const BEST_DISTANCES_M = [100, 500, 1000, 1852] as const;

/** Two kept fixes further apart than this, in milliseconds, don't belong to the same run. */
export const MAX_GAP_MS = 2000;
