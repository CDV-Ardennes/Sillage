import { useSyncExternalStore } from 'react';

import { useProfileId } from '@/hooks/use-auth';
import { getDeletedIds, getSavedSessions, subscribeToSavedSessions } from '@/sessions/storage';
import type { SavedSessions } from '@/sessions/types';

/** The sessions of the sailor on this phone, the newest first. */
export function useSavedSessions(): SavedSessions {
  const profileId = useProfileId();
  const read = () => getSavedSessions(profileId);

  return useSyncExternalStore(subscribeToSavedSessions, read, read);
}

/** The ids of the sessions that the sailor has deleted, until the API knows it. */
export function useDeletedIds(): ReadonlySet<string> {
  const profileId = useProfileId();
  const read = () => getDeletedIds(profileId);

  return useSyncExternalStore(subscribeToSavedSessions, read, read);
}
