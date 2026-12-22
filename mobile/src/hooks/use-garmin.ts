import { useSyncExternalStore } from 'react';

import type { GarminActivity } from '@/garmin/activities';
import {
  getGarminSnapshot,
  getServerGarminSnapshot,
  subscribeToGarmin,
  type GarminState,
} from '@/garmin/sync';
import { findBlock } from '@/imports/selection';
import type { SavedSession } from '@/sessions/types';

export function useGarmin(): GarminState {
  return useSyncExternalStore(subscribeToGarmin, getGarminSnapshot, getServerGarminSnapshot);
}

/** The activities that the sailor can import: not those already on the phone, even from another source. */
export function importableActivities(
  activities: readonly GarminActivity[],
  saved: readonly SavedSession[],
): { offered: GarminActivity[]; ignored: GarminActivity[] } {
  const importable = activities.filter((activity) => findBlock(activity, saved) === null);

  return {
    offered: importable.filter(({ isIgnored }) => !isIgnored),
    ignored: importable.filter(({ isIgnored }) => isIgnored),
  };
}
