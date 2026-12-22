import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

function subscribe(listener: () => void): () => void {
  const subscription = AppState.addEventListener('change', listener);
  return () => subscription.remove();
}

/**
 * False in the background. The `inactive` state of iOS counts as visible: the app gets it under a system
 * dialog, such as the one of a permission.
 */
export function useIsAppVisible(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => AppState.currentState !== 'background',
    () => true,
  );
}
