/** What the app keeps between two launches, next to the refresh token (ADR 0014). */
import * as SecureStore from 'expo-secure-store';

import { isProfile, type Profile } from '@/profile/profile';

const PROFILE_KEY = 'profile';
const ASK_CREDENTIALS_KEY = 'ask-credentials';

/** The last known profile, shown without network. */
export async function loadProfile(): Promise<Profile | null> {
  try {
    const stored: unknown = JSON.parse((await SecureStore.getItemAsync(PROFILE_KEY)) ?? 'null');

    return isProfile(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** Null deletes it. It is only a copy: a failure is not an error. */
export async function storeProfile(profile: Profile | null): Promise<void> {
  try {
    if (profile === null) {
      await SecureStore.deleteItemAsync(PROFILE_KEY);
    } else {
      await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(profile));
    }
  } catch {
    // The API has the profile.
  }
}

/** True when a logout didn't reach Coupée: its session may still be open in the browser. */
export async function mustAskCredentials(): Promise<boolean> {
  return (await SecureStore.getItemAsync(ASK_CREDENTIALS_KEY)) !== null;
}

export async function setMustAskCredentials(ask: boolean): Promise<void> {
  if (ask) {
    await SecureStore.setItemAsync(ASK_CREDENTIALS_KEY, 'true');
  } else {
    await SecureStore.deleteItemAsync(ASK_CREDENTIALS_KEY);
  }
}
