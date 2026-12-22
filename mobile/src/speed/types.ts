import type { BoatType } from '@/sessions/boat-types';

import { noBestSpeeds, type BestSpeeds } from './best';

export type SessionStatus = 'idle' | 'starting' | 'tracking' | 'denied' | 'error';

/** What is known at the start of a session. It can't change until the stop. */
export type SessionSetup = {
  boatType: BoatType;
  /** The sailor, null in a build without login. */
  profileId: string | null;
};

/** `empty`: no valid point, so nothing is saved. `failed`: the phone couldn't save it. */
export type SessionOutcome = 'saved' | 'empty' | 'failed';

export type SessionResult = {
  boatType: BoatType;
  durationMs: number;
  bests: BestSpeeds;
  outcome: SessionOutcome;
};

export type SessionState = {
  status: SessionStatus;
  /** Filtered speed over ground in knots, null before the first kept fix. */
  speedKn: number | null;
  /** Timestamp of the last kept fix (milliseconds since epoch), null before the first one. */
  lastKeptAt: number | null;
  /** When the measurement started (milliseconds since epoch), null outside a session. */
  startedAt: number | null;
  /** Best average speeds of the running session. */
  bests: BestSpeeds;
  /** The session that just stopped, until the sailor closes it or starts again. */
  result: SessionResult | null;
};

export const idleSession: SessionState = {
  status: 'idle',
  speedKn: null,
  lastKeptAt: null,
  startedAt: null,
  bests: noBestSpeeds,
  result: null,
};
