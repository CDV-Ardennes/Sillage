import type { BoatType } from '@/sessions/boat-types';
import type { BestSpeeds } from '@/speed/best';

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
  /** UUID v7 made on the phone. It becomes the id on the API. */
  id: string;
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
  /** Horizontal accuracy in meters. */
  accuracy: number;
};

export type SavedSessions =
  { status: 'ready'; sessions: readonly SavedSession[] } | { status: 'error' };
