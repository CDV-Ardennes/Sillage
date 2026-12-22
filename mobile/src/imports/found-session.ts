import { IMPORT_NAMESPACE } from '@/constants/imports';
import { uuidV5 } from '@/sessions/uuid';

import type { Recording } from './fit';
import { measureTrack, type MeasuredTrack } from './measure';

/** A session read in a file, not saved yet. */
export type FoundSession = MeasuredTrack & {
  /** The same for the same file and the same sailor, on every phone. */
  id: string;
  /** Code of the FIT format, null when the file has none. */
  sport: string | null;
  /** Meters, null when the file doesn't tell it. */
  distance: number | null;
};

/** Why nothing can be imported from a file. */
export type Refusal = 'unreadable' | 'noTrack' | 'tooLarge';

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
  const measured = measureTrack(recording.points);
  if (typeof measured === 'string') {
    return measured;
  }

  return {
    ...measured,
    id: await identify(profileId, recording, measured.startedAt),
    sport: recording.sport,
    distance: recording.distance,
  };
}
