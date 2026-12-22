import type { BoatType } from '@/sessions/boat-types';
import type { BestSpeeds } from '@/speed/best';

/** Where the points come from: measured by the phone, or imported from a file (ADR 0027). The API has the same codes. */
export type SessionSource = 'phone' | 'file';

export type NewSession = {
  /** The sailor, null in a build without login. */
  profileId: string | null;
  boatType: BoatType;
  /** Milliseconds since epoch. */
  startedAt: number;
  endedAt: number;
  bests: BestSpeeds;
};

/** A session of the history, without its track. */
export type SavedSession = NewSession & {
  /** UUID made on the phone: v7 for a measurement, v5 for an import. It becomes the id on the API. */
  id: string;
  source: SessionSource;
  /** The API has the session (ADR 0021). */
  isUploaded: boolean;
  /** False: the sailor took it out of the rankings (ADR 0023). */
  isRanked: boolean;
};

/** A fix kept by the filter, before the median: the input of the best speeds. */
export type TrackPoint = {
  /** Milliseconds since epoch, an integer. */
  timestamp: number;
  latitude: number;
  longitude: number;
  /** Doppler speed in m/s. */
  speed: number;
  /** Horizontal accuracy in meters. Null when the file of an import doesn't have it. */
  accuracy: number | null;
};

export type SavedSessions =
  { status: 'ready'; sessions: readonly SavedSession[] } | { status: 'error' };
