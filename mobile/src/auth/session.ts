/**
 * The login of the sailor and their profile (ADR 0014), an external store like the speed session.
 *
 * Only a refusal of the refresh token by Coupée logs the sailor out. A missing network, an error of Coupée or an error
 * of the API never does.
 */
import { Platform } from 'react-native';

import { ApiError, getApiUrl } from '@/api/client';
import { endCoupeeSession, LoginExpiredError, logInWithCoupee } from '@/auth/coupee';
import {
  loadProfile,
  mustAskCredentials,
  setMustAskCredentials,
  storeProfile,
} from '@/auth/storage';
import {
  deleteTokens,
  getRefreshToken,
  restoreTokens,
  saveTokens,
  setLoginExpiredListener,
} from '@/auth/tokens';
import {
  createProfile,
  deleteProfile,
  fetchProfile,
  renameProfile,
  type Profile,
} from '@/profile/profile';
import { getSessionSnapshot, stopSession, subscribeToSession } from '@/speed/session';

export type AuthState =
  /** No login: the web version, or a build without API. */
  | { status: 'disabled' }
  | { status: 'restoring' }
  | { status: 'loggedOut' }
  | { status: 'needsNickname' }
  /** Logged in, but the profile was never loaded and can't be now. */
  | { status: 'unavailable' }
  | { status: 'loggedIn'; profile: Profile };

const disabled: AuthState = { status: 'disabled' };

let state: AuthState = Platform.OS === 'web' ? disabled : { status: 'restoring' };
/** Changes with each login and logout: a late answer for the former one is ignored. */
let login = 0;
const listeners = new Set<() => void>();

function setState(next: AuthState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

export function getAuthSnapshot(): AuthState {
  return state;
}

/** The server rendering, which only exists for the web version. */
export function getServerAuthSnapshot(): AuthState {
  return disabled;
}

export function subscribeToAuth(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function isMeasuring(): boolean {
  const { status } = getSessionSnapshot();

  return status === 'starting' || status === 'tracking';
}

/** Another screen must not replace « Arrêter » on the water: it waits for the end of the measurement. */
function afterMeasurement(action: () => void): void {
  const current = login;
  const run = () => {
    if (login === current) {
      action();
    }
  };
  if (!isMeasuring()) {
    run();
    return;
  }
  const unsubscribe = subscribeToSession(() => {
    if (!isMeasuring()) {
      unsubscribe();
      run();
    }
  });
}

/** `current` is the login that asked for the profile. */
function setProfile(profile: Profile, current: number): void {
  if (login !== current) {
    return;
  }
  void storeProfile(profile);
  setState({ status: 'loggedIn', profile });
}

function askNickname(): void {
  void storeProfile(null);
  setState({ status: 'needsNickname' });
}

async function forget(): Promise<void> {
  await deleteTokens();
  await storeProfile(null);
  login += 1;
  setState({ status: 'loggedOut' });
}

setLoginExpiredListener(() => {
  afterMeasurement(() => {
    forget().catch(() => setState({ status: 'loggedOut' }));
  });
});

/** At launch. The last known profile opens the app at once, then the API confirms it. */
export async function restoreAuth(): Promise<void> {
  if (Platform.OS === 'web' || getApiUrl() === null) {
    setState(disabled);
    return;
  }
  try {
    if (!(await restoreTokens())) {
      setState({ status: 'loggedOut' });
      return;
    }
  } catch {
    setState({ status: 'unavailable' });
    return;
  }
  const profile = await loadProfile();
  if (profile !== null) {
    setState({ status: 'loggedIn', profile });
  }
  await loadCurrentProfile();
}

async function loadCurrentProfile(): Promise<void> {
  const current = login;
  try {
    const profile = await fetchProfile();
    if (profile !== null) {
      setProfile(profile, current);
    } else if (login === current) {
      afterMeasurement(askNickname);
    }
  } catch (error) {
    // The listener above handles an expired login.
    if (login === current && !(error instanceof LoginExpiredError) && state.status !== 'loggedIn') {
      setState({ status: 'unavailable' });
    }
  }
}

/** After `unavailable`. */
export async function retryAuth(): Promise<void> {
  if (getRefreshToken() === null) {
    await restoreAuth();
  } else {
    await loadCurrentProfile();
  }
}

/** Nothing happens when the sailor closes the browser. Throws when the login fails. */
export async function logIn(): Promise<void> {
  const tokens = await logInWithCoupee(await mustAskCredentials());
  if (tokens === null) {
    return;
  }
  await saveTokens(tokens);
  login += 1;
  await setMustAskCredentials(false).catch(() => {});
  await loadCurrentProfile();
}

/** Ends the session in the app and in Coupée. Without network, the next login asks for the credentials. */
export async function logOut(): Promise<void> {
  if (isMeasuring()) {
    await stopSession();
  }
  const refreshToken = getRefreshToken();
  if (refreshToken !== null) {
    await setMustAskCredentials(true);
    try {
      await endCoupeeSession(refreshToken);
      await setMustAskCredentials(false);
    } catch {
      // The mark stays for the next login.
    }
  }
  await forget();
}

/** The first login. Throws the `ApiError` of a refused nickname. */
export async function chooseNickname(nickname: string): Promise<void> {
  const current = login;
  try {
    setProfile(await createProfile(nickname), current);
  } catch (error) {
    // The answer of a former attempt was lost, or another phone was faster.
    if (error instanceof ApiError && error.status === 409) {
      await loadCurrentProfile();
      return;
    }
    throw error;
  }
}

/** Throws the `ApiError` of a refused nickname. */
export async function changeNickname(nickname: string): Promise<void> {
  const current = login;
  try {
    setProfile(await renameProfile(nickname), current);
  } catch (error) {
    // The profile was deleted on another phone.
    if (error instanceof ApiError && error.status === 404) {
      afterMeasurement(askNickname);
      return;
    }
    throw error;
  }
}

/** Deletes the profile and its data, then logs out. The Coupée account stays. */
export async function deleteAccount(): Promise<void> {
  await deleteProfile();
  await logOut();
}
