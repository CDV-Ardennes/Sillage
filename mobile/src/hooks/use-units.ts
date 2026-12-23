import { useSyncExternalStore } from 'react';

import type { Units } from '@/units/types';
import { getUnits, subscribeToUnits } from '@/units/units';

/** The units chosen on this phone. The screen is drawn again when they change. */
export function useUnits(): Units {
  return useSyncExternalStore(subscribeToUnits, getUnits, getUnits);
}
