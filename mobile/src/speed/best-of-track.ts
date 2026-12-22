import { BEST_DISTANCES_M, MAX_GAP_MS } from '@/constants/best-speed';
import { MS_TO_KN } from '@/constants/speed-filter';

import { noBestSpeeds, type BestDistance, type BestSpeeds, type SpeedPoint } from './best';

/** Points without a gap between them, as two lists with the same indexes. */
type Run = {
  /** Meters sailed since the start of the run. */
  distances: number[];
  /** Milliseconds since epoch. */
  times: number[];
};

function splitIntoRuns(points: readonly SpeedPoint[]): Run[] {
  const runs: Run[] = [];
  let run: Run | null = null;
  let previous: SpeedPoint | null = null;
  let meters = 0;
  for (const point of points) {
    if (run === null || previous === null || point.timestamp - previous.timestamp > MAX_GAP_MS) {
      run = { distances: [], times: [] };
      runs.push(run);
      meters = 0;
    } else {
      const seconds = (point.timestamp - previous.timestamp) / 1000;
      meters += ((previous.speed + point.speed) / 2) * seconds;
    }
    run.distances.push(meters);
    run.times.push(point.timestamp);
    previous = point;
  }

  return runs;
}

/** In meters per millisecond. */
function speedBetween({ distances, times }: Run, start: number, end: number): number {
  return (distances[end] - distances[start]) / (times[end] - times[start]);
}

/**
 * The highest average speed of the stretches that cover at least `minimum` meters. 0 without any.
 *
 * On a graph of the distance over the time, the speed of a stretch is a slope, so only the starts of the lower convex
 * hull can give the highest one. Each point enters the hull once and leaves it once. The result is exact.
 */
function fastestStretch(run: Run, minimum: number): number {
  /** The starts that can still give the best, in time order. Those before `first` are done. */
  const hull: number[] = [];
  let first = 0;
  let next = 0;
  let best = 0;
  run.distances.forEach((meters, end) => {
    for (; next < end && meters - run.distances[next] >= minimum; next++) {
      while (
        hull.length - first > 1 &&
        speedBetween(run, hull[hull.length - 2], hull[hull.length - 1]) >=
          speedBetween(run, hull[hull.length - 1], next)
      ) {
        hull.pop();
      }
      hull.push(next);
    }
    if (hull.length === 0) {
      return;
    }
    while (
      first < hull.length - 1 &&
      speedBetween(run, hull[first], end) <= speedBetween(run, hull[first + 1], end)
    ) {
      first++;
    }
    best = Math.max(best, speedBetween(run, hull[first], end));
  });

  return best;
}

/**
 * The best average speeds of a whole track, with the definition of ADR 0007. Points must come in order.
 *
 * `addFix` gives the same values one point at a time, for the measurement. On a whole track it is too slow: a day with
 * the boat mostly at rest takes minutes. The API has this calculation in `api/src/Speed/Run.php`.
 */
export function bestSpeedsOf(points: readonly SpeedPoint[]): BestSpeeds {
  const bests: Record<BestDistance, number | null> = { ...noBestSpeeds };
  for (const run of splitIntoRuns(points)) {
    for (const distance of BEST_DISTANCES_M) {
      const speedKn = fastestStretch(run, distance) * 1000 * MS_TO_KN;
      if (speedKn > (bests[distance] ?? 0)) {
        bests[distance] = speedKn;
      }
    }
  }

  return bests;
}
