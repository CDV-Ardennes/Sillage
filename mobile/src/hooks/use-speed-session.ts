import { useEffect, useState, useSyncExternalStore } from 'react';

import { MAX_FIX_AGE_MS } from '@/constants/speed-filter';
import { useProfileId } from '@/hooks/use-auth';
import type { BoatType } from '@/sessions/boat-types';
import {
  dismissResult,
  getSessionSnapshot,
  isSessionSupported,
  startSession,
  stopSession,
  subscribeToSession,
} from '@/speed/session';

/**
 * Current speed session. `speedKn` is null before the first kept fix and when the last kept fix
 * is older than `MAX_FIX_AGE_MS`. The bests don't get old.
 */
export function useSpeedSession() {
  const session = useSyncExternalStore(subscribeToSession, getSessionSnapshot, getSessionSnapshot);
  const profileId = useProfileId();
  const [now, setNow] = useState(() => Date.now());
  const tracking = session.status === 'tracking';

  useEffect(() => {
    if (!tracking) {
      return;
    }
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [tracking]);

  const fresh = session.lastKeptAt !== null && now - session.lastKeptAt <= MAX_FIX_AGE_MS;

  return {
    status: session.status,
    speedKn: fresh ? session.speedKn : null,
    bests: session.bests,
    result: session.result,
    elapsedMs: session.startedAt === null ? 0 : Math.max(0, now - session.startedAt),
    isSupported: isSessionSupported,
    start: (boatType: BoatType) => startSession({ boatType, profileId }),
    stop: stopSession,
    dismissResult,
  };
}
