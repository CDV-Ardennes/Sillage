import { useSyncExternalStore } from 'react';

import { isPushOn, subscribeToPush } from '@/push/device';

/** True when the sailor wants the notifications of Garmin on this phone. */
export function useIsPushOn(): boolean {
  return useSyncExternalStore(subscribeToPush, isPushOn, () => false);
}
