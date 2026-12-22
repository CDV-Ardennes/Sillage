import { useSyncExternalStore } from 'react';

import { useProfileId } from '@/hooks/use-auth';
import { getSavedSessions, subscribeToSavedSessions } from '@/sessions/storage';
import type { SavedSessions } from '@/sessions/types';

/** The sessions of the sailor on this phone, the newest first. */
export function useSavedSessions(): SavedSessions {
  const profileId = useProfileId();
  const read = () => getSavedSessions(profileId);

  return useSyncExternalStore(subscribeToSavedSessions, read, read);
}
