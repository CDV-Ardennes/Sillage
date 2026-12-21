/**
 * Thresholds of the GPS speed filter (`src/speed/filter.ts`).
 * Starting values, to be tuned with real sailing data.
 */

/** Drop a fix whose horizontal accuracy is worse than this, in meters. */
export const MAX_ACCURACY_M = 20;

/** Drop a fix older than this when it is processed, in milliseconds. Also the display staleness limit. */
export const MAX_FIX_AGE_MS = 5000;

/** Drop a fix whose speed change against the last kept fix implies a higher acceleration, in m/s². */
export const MAX_ACCELERATION_MS2 = 3;

/** Drop a fix faster than this, in knots (above current speed sailing records). */
export const MAX_SPEED_KN = 70;

/** Number of kept fixes in the moving median. */
export const MEDIAN_WINDOW = 5;

/** Meters per second to knots. */
export const MS_TO_KN = 1.943844;
