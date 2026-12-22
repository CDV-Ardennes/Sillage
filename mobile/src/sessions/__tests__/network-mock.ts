/**
 * Fake of `expo-network` for tests. Usage:
 *
 *   jest.mock('expo-network', () => jest.requireActual('@/sessions/__tests__/network-mock').mockNetwork);
 */
import type { NetworkState } from 'expo-network';

let isOnline = true;
const listeners = new Set<(state: NetworkState) => void>();

function state() {
  return {
    type: isOnline ? 'CELLULAR' : 'NONE',
    isConnected: isOnline,
    isInternetReachable: isOnline,
  };
}

export const mockNetwork = {
  NetworkStateType: { NONE: 'NONE' },
  getNetworkStateAsync: async () => state(),
  addNetworkStateListener: (listener: (state: unknown) => void) => {
    listeners.add(listener);
    return { remove: () => void listeners.delete(listener) };
  },
};

/** Tells the app, even when nothing changes: Android does it for each change of the signal. */
export function setOnline(value: boolean): void {
  isOnline = value;
  listeners.forEach((listener) => listener(state() as NetworkState));
}

export function countNetworkListeners(): number {
  return listeners.size;
}

export function resetNetwork(): void {
  isOnline = true;
  listeners.clear();
}
