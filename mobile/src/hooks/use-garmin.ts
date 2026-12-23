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

/**
 * The activities that the sailor can import: not those already on the phone, even from another source, nor those of a
 * session that they have just deleted, which the API is about to ignore (ADR 0031).
 */
export function importableActivities(
  activities: readonly GarminActivity[],
  saved: readonly SavedSession[],
  deletedIds: ReadonlySet<string>,
): { offered: GarminActivity[]; ignored: GarminActivity[] } {
  const importable = activities.filter(
    (activity) => !deletedIds.has(activity.id) && findBlock(activity, saved) === null,
  );

  return {
    offered: importable.filter(({ isIgnored }) => !isIgnored),
    ignored: importable.filter(({ isIgnored }) => isIgnored),
  };
}
