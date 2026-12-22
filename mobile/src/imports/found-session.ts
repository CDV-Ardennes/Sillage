import { IMPORT_NAMESPACE, MAX_POINTS } from '@/constants/imports';
import type { TrackPoint } from '@/sessions/types';
import { uuidV5 } from '@/sessions/uuid';
import type { BestSpeeds } from '@/speed/best';
import { bestSpeedsOf } from '@/speed/best-of-track';
import { filterRecordedFix, initialFilterState } from '@/speed/filter';

import type { Recording } from './fit';

/** A session read in a file, not saved yet. */
export type FoundSession = {
  /** The same for the same file and the same sailor, on every phone. */
  id: string;
  /** Milliseconds since epoch. */
  startedAt: number;
  endedAt: number;
  /** Code of the FIT format, null when the file has none. */
  sport: string | null;
  /** Meters, null when the file doesn't tell it. */
  distance: number | null;
  bests: BestSpeeds;
  /** The points kept by the filter. */
  track: TrackPoint[];
};

/** Why nothing can be imported from a file. */
export type Refusal = 'unreadable' | 'noTrack' | 'tooLarge';

function keepValid(points: readonly TrackPoint[]): TrackPoint[] {
  let filter = initialFilterState;

  return points.filter((point) => {
    const { state, rejected } = filterRecordedFix(filter, point);
    filter = state;

    return rejected === null;
  });
}

/**
 * The identity of a session is its sailor, its watch and the time of the file: importing it again never makes another
 * session. The name of the watch isn't in it, because an update of the parser can change it.
 */
function identify(profileId: string, recording: Recording, startedAt: number): Promise<string> {
  const { serialNumber, createdAt } = recording;

  return uuidV5(
    IMPORT_NAMESPACE,
    `${profileId}/${serialNumber ?? 'unknown'}/${createdAt ?? startedAt}`,
  );
}

export async function toFoundSession(
  recording: Recording,
  profileId: string,
): Promise<FoundSession | Refusal> {
  const track = keepValid(recording.points);
  const first = track.at(0);
  const last = track.at(-1);
  if (first === undefined || last === undefined) {
    return 'noTrack';
  }
  if (track.length > MAX_POINTS) {
    return 'tooLarge';
  }

  return {
    id: await identify(profileId, recording, first.timestamp),
    startedAt: first.timestamp,
    endedAt: last.timestamp,
    sport: recording.sport,
    distance: recording.distance,
    bests: bestSpeedsOf(track),
    track,
  };
}
