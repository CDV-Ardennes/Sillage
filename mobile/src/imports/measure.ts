import { MAX_POINTS } from '@/constants/imports';
import type { TrackPoint } from '@/sessions/types';
import type { BestSpeeds } from '@/speed/best';
import { bestSpeedsOf } from '@/speed/best-of-track';
import { filterRecordedFix, initialFilterState } from '@/speed/filter';

/** What a session needs from the points of a watch, whatever gave them: a file (ADR 0027) or Garmin (ADR 0028). */
export type MeasuredTrack = {
  /** Milliseconds since epoch. */
  startedAt: number;
  endedAt: number;
  bests: BestSpeeds;
  /** The points kept by the filter. */
  track: TrackPoint[];
};

function keepValid(points: readonly TrackPoint[]): TrackPoint[] {
  let filter = initialFilterState;

  return points.filter((point) => {
    const { state, rejected } = filterRecordedFix(filter, point);
    filter = state;

    return rejected === null;
  });
}

/** Tells why nothing can be imported when no point is kept, or when there are too many. */
export function measureTrack(
  points: readonly TrackPoint[],
): MeasuredTrack | 'noTrack' | 'tooLarge' {
  const track = keepValid(points);
  const first = track.at(0);
  const last = track.at(-1);
  if (first === undefined || last === undefined) {
    return 'noTrack';
  }
  if (track.length > MAX_POINTS) {
    return 'tooLarge';
  }

  return {
    startedAt: first.timestamp,
    endedAt: last.timestamp,
    bests: bestSpeedsOf(track),
    track,
  };
}
