import type { SavedSession } from '@/sessions/types';

/** Why a session can't be ticked. */
export type Block =
  | 'imported'
  /** With a session already on the phone. */
  | 'overlapsSaved'
  /** With another one of the list, which is ticked. */
  | 'overlapsTicked';

/** The sports ticked at first. A watch without a sailing profile records a `generic` activity. */
const SAILING_SPORTS: readonly (string | null)[] = [
  null,
  'generic',
  'sailing',
  'windsurfing',
  'kitesurfing',
  'wind_kite_surfing',
];

type Period = {
  id: string;
  /** Milliseconds since epoch. */
  startedAt: number;
  endedAt: number;
};

/** A session of the list, read in a file or sent by Garmin. */
export type Candidate = Period & {
  /** Code of the sport, null when it is unknown. */
  sport: string | null;
  /** Meters. */
  distance: number | null;
};

function overlaps(one: Period, other: Period): boolean {
  return one.startedAt < other.endedAt && other.startedAt < one.endedAt;
}

/** Null when the session can be ticked. */
export function findBlock(
  session: Period,
  saved: readonly SavedSession[],
  ticked: readonly Period[] = [],
): Block | null {
  if (saved.some(({ id }) => id === session.id)) {
    return 'imported';
  }
  if (saved.some((other) => overlaps(session, other))) {
    return 'overlapsSaved';
  }

  return ticked.some((other) => other.id !== session.id && overlaps(session, other))
    ? 'overlapsTicked'
    : null;
}

/** The ids of the sessions ticked when the list opens. */
export function tickSailing(
  found: readonly Candidate[],
  saved: readonly SavedSession[],
): ReadonlySet<string> {
  const ticked: Candidate[] = [];
  for (const session of found) {
    if (SAILING_SPORTS.includes(session.sport) && findBlock(session, saved, ticked) === null) {
      ticked.push(session);
    }
  }

  return new Set(ticked.map(({ id }) => id));
}
