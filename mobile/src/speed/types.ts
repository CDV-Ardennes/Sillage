import { noBestSpeeds, type BestSpeeds } from './best';

export type SessionStatus = 'idle' | 'starting' | 'tracking' | 'denied' | 'error';

export type SessionState = {
  status: SessionStatus;
  /** Filtered speed over ground in knots, null before the first kept fix. */
  speedKn: number | null;
  /** Timestamp of the last kept fix (milliseconds since epoch), null before the first one. */
  lastKeptAt: number | null;
  /** When the measurement started (milliseconds since epoch), null outside a session. */
  startedAt: number | null;
  /** Best average speeds. They stay after the stop, until the next start. */
  bests: BestSpeeds;
};

export const idleSession: SessionState = {
  status: 'idle',
  speedKn: null,
  lastKeptAt: null,
  startedAt: null,
  bests: noBestSpeeds,
};
