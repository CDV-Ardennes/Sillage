import { useSyncExternalStore } from 'react';

import { isMeasuring, subscribeToSession } from '@/speed/session';

/** Doesn't draw the screen again at each fix, unlike `useSpeedSession`. */
export function useIsMeasuring(): boolean {
  return useSyncExternalStore(subscribeToSession, isMeasuring, isMeasuring);
}
