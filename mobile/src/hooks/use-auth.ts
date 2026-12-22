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
