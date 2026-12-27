/**
 * The choice to be notified of the new activities of Garmin on this phone (ADR 0033), an external store like the units.
 * The phone keeps an id while the choice is on, and the API has the push token under this id. The token is never stored
 * here.
 */
import { randomUUID } from 'expo-crypto';
import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setAutoServerRegistrationEnabledAsync,
  setNotificationChannelAsync,
  unregisterForNotificationsAsync,
} from 'expo-notifications';
import KeyValueStore from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import { ApiError, getApiUrl, request } from '@/api/client';
import { PUSH_CHANNEL, PUSH_LOGOUT_TIMEOUT_MS } from '@/constants/push';
import i18n from '@/i18n';

const DEVICE_KEY = 'push-device';
/** Present until Google knows that the token has ended. */
const ENDING_KEY = 'push-ending';

/** Null when the choice is off, undefined until the first read. */
let device: string | null | undefined;
/** Changes when the choice ends: an answer for the former one is too late. */
let version = 0;
/** The API has the token of this launch. */
let isRegistered = false;
/** The end of the former token at Google. A new one must come after it. */
let leaving: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

/** Android only: iOS needs a paid Apple account (ADR 0008). */
export function isPushSupported(): boolean {
  return Platform.OS === 'android' && getApiUrl() !== null;
}

function getDevice(): string | null {
  if (device === undefined) {
    try {
      device = KeyValueStore.getItemSync(DEVICE_KEY);
    } catch {
      device = null;
    }
  }

  return device;
}

function setDevice(next: string | null): void {
  device = next;
  isRegistered = next !== null;
  try {
    if (next === null) {
      KeyValueStore.removeItemSync(DEVICE_KEY);
    } else {
      KeyValueStore.setItemSync(DEVICE_KEY, next);
    }
  } catch {
    // The choice still applies until the app is closed.
  }
  listeners.forEach((listener) => listener());
}

export function isPushOn(): boolean {
  return getDevice() !== null;
}

export function subscribeToPush(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** False when the choice is already on, or when Android would refuse without asking the sailor. */
export async function canOfferPush(): Promise<boolean> {
  if (!isPushSupported() || isPushOn()) {
    return false;
  }
  const { granted, canAskAgain } = await getPermissionsAsync();

  return granted || canAskAgain;
}

async function askPermission(): Promise<boolean> {
  // Android 13 only asks once the app has a channel.
  await setNotificationChannelAsync(PUSH_CHANNEL, {
    name: i18n.t('garmin.push.channel'),
    importance: AndroidImportance.DEFAULT,
  });

  return (await requestPermissionsAsync()).granted;
}

async function sendToken(id: string): Promise<void> {
  await leaving;
  const { data: token } = await getExpoPushTokenAsync();
  await request('PUT', `/api/push_devices/${id}`, { body: { token } });
}

/** An unknown phone is what we want. */
async function sendDeletion(id: string): Promise<void> {
  try {
    await request('DELETE', `/api/push_devices/${id}`);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) {
      throw error;
    }
  }
}

function setEnding(isEnding: boolean): void {
  try {
    if (isEnding) {
      KeyValueStore.setItemSync(ENDING_KEY, '1');
    } else {
      KeyValueStore.removeItemSync(ENDING_KEY);
    }
  } catch {
    // The end is only tried once.
  }
}

/** The token stops working at Google, so that the API forgets it even when the phone couldn't tell. */
function endToken(): void {
  setEnding(true);
  leaving = (async () => {
    // Otherwise Expo gets the next token of this phone, and the former address works again.
    await setAutoServerRegistrationEnabledAsync(false);
    await unregisterForNotificationsAsync();
    setEnding(false);
  })().catch(() => {});
}

/** At launch: the choice can have ended without network. */
export function finishEnding(): void {
  try {
    if (KeyValueStore.getItemSync(ENDING_KEY) !== null) {
      endToken();
    }
  } catch {
    // The next launch tries again.
  }
}

/** False when the sailor refuses the notifications. Throws when Expo or the API can't be reached: the choice stays off. */
export async function turnPushOn(): Promise<boolean> {
  if (!(await askPermission())) {
    return false;
  }
  const current = version;
  const id = randomUUID();
  try {
    await sendToken(id);
  } catch (error) {
    // The API can have saved it, although its answer was lost.
    void sendDeletion(id).catch(() => {});
    throw error;
  }
  if (version === current) {
    setEnding(false);
    setDevice(id);
  }

  return true;
}

/** Throws when the API can't be reached: the choice stays on. */
export async function turnPushOff(): Promise<void> {
  const id = getDevice();
  if (id === null) {
    return;
  }
  await sendDeletion(id);
  forgetPush();
}

/**
 * After each reading of Garmin. The API forgets the phones of a sailor who disconnects Garmin, even on another phone or
 * at Garmin, and Android can take the permission back at any time. Never throws.
 */
export async function checkPush(isGarminConnected: boolean): Promise<void> {
  const id = getDevice();
  if (id === null || !isPushSupported()) {
    return;
  }
  if (!isGarminConnected) {
    forgetPush();
    return;
  }
  const current = version;
  try {
    if (!(await getPermissionsAsync()).granted) {
      await turnPushOff();
    } else if (!isRegistered) {
      isRegistered = true;
      await sendToken(id);
    }
  } catch (error) {
    if (version !== current) {
      return;
    }
    isRegistered = false;
    // The id belongs to another sailor.
    if (error instanceof ApiError && error.status === 404) {
      forgetPush();
    }
  }
}

/** Before a logout, while the API still accepts the sailor. A failure doesn't stop the logout. */
export async function tellLogout(): Promise<void> {
  const id = getDevice();
  if (id === null) {
    return;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    sendDeletion(id).catch(() => {}),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, PUSH_LOGOUT_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timer);
}

/** Ends the choice on this phone, without telling the API. */
export function forgetPush(): void {
  version += 1;
  if (getDevice() !== null) {
    setDevice(null);
    endToken();
  }
}
