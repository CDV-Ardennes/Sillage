import { useSyncExternalStore } from 'react';

import {
  getAuthSnapshot,
  getServerAuthSnapshot,
  subscribeToAuth,
  type AuthState,
} from '@/auth/session';

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribeToAuth, getAuthSnapshot, getServerAuthSnapshot);
}

/** The profile that owns the sessions of this phone, null in a build without login. */
export function useProfileId(): string | null {
  const auth = useAuth();

  return auth.status === 'loggedIn' ? auth.profile.id : null;
}
