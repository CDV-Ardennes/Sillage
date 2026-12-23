/**
 * What the app knows of Garmin (ADR 0028), an external store like the login. It is read again at launch, after a login,
 * when the app comes back to the screen, and when the sailor asks for it. Never during a measurement.
 */
import { getNetworkStateAsync, NetworkStateType } from 'expo-network';
import { AppState } from 'react-native';

import { getAuthSnapshot, subscribeToAuth } from '@/auth/session';
import { isMeasuring } from '@/speed/session';

import { fetchActivities, sendIgnored, type GarminActivity } from './activities';
import { fetchConnection, type GarminConnection } from './connection';

export type GarminState = {
  /** Null until the API has answered. */
  connection: GarminConnection | null;
  /** The newest first, the ignored ones included. */
  activities: readonly GarminActivity[];
  /** Of the last reading. `idle` before the first one. */
  status: 'idle' | 'syncing' | 'ready' | 'offline' | 'failed';
};

const initial: GarminState = { connection: null, activities: [], status: 'idle' };

let state: GarminState = initial;
/** The sailor that the state is about. */
let profileId: string | null = null;
/** Changes with each action of the sailor: a reading that started before it is too old. */
let version = 0;
const listeners = new Set<() => void>();

function setState(changes: Partial<GarminState>): void {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
}

export function getGarminSnapshot(): GarminState {
  return state;
}

export function getServerGarminSnapshot(): GarminState {
  return initial;
}

export function subscribeToGarmin(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function currentProfileId(): string | null {
  const auth = getAuthSnapshot();

  return auth.status === 'loggedIn' ? auth.profile.id : null;
}

/** Forgets what belongs to the former sailor. */
function followProfile(): boolean {
  const next = currentProfileId();
  if (next === profileId) {
    return false;
  }
  profileId = next;
  version += 1;
  setState(initial);

  return true;
}

/** Never throws: `status` has the result. A failure keeps what is already known. */
export async function syncGarmin(): Promise<void> {
  followProfile();
  if (profileId === null || state.status === 'syncing' || isMeasuring()) {
    return;
  }
  const current = version;
  setState({ status: 'syncing' });

  let result: Partial<GarminState>;
  try {
    if ((await getNetworkStateAsync()).type === NetworkStateType.NONE) {
      result = { status: 'offline' };
    } else {
      const connection = await fetchConnection();
      const activities = connection.isConnected ? await fetchActivities() : [];
      result = { connection, activities, status: 'ready' };
    }
  } catch {
    result = { status: 'failed' };
  }
  // Otherwise the sailor has changed, or did something meanwhile that this answer doesn't know.
  if (version === current) {
    setState(result);
  }
}

/** After an action of the sailor, which knows more than a reading in progress. */
export function setConnection(connection: GarminConnection): void {
  version += 1;
  setState({ connection, activities: [], status: 'ready' });
}

/** Ignores an activity, or brings it back. Throws when the API can't. */
export async function setIgnored(id: string, isIgnored: boolean): Promise<void> {
  const current = profileId;
  await sendIgnored(id, isIgnored);
  if (profileId !== current) {
    return;
  }
  version += 1;
  setState({
    activities: state.activities.map((activity) =>
      activity.id === id ? { ...activity, isIgnored } : activity,
    ),
    // The reading in progress is dropped.
    status: state.status === 'syncing' ? 'ready' : state.status,
  });
}

/**
 * The API has just deleted the session with this id (ADR 0031). What the app knows of its activity is too old, and so is
 * the reading in progress: read Garmin again after it.
 */
export function forgetActivity(id: string): void {
  version += 1;
  setState({
    activities: state.activities.filter((activity) => activity.id !== id),
    status: state.status === 'syncing' ? 'ready' : state.status,
  });
}

/** Reads Garmin from now on. Returns the function that stops it. */
export function startGarminSync(): () => void {
  const appState = AppState.addEventListener('change', (next) => {
    if (next === 'active') {
      void syncGarmin();
    }
  });
  const unsubscribeFromAuth = subscribeToAuth(() => {
    // The login also changes with the nickname.
    if (followProfile()) {
      void syncGarmin();
    }
  });
  void syncGarmin();

  return () => {
    appState.remove();
    unsubscribeFromAuth();
  };
}
