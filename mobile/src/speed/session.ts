/**
 * Speed tracking session: GPS updates through a background location task, filtered, kept in memory only.
 *
 * Imported from the root layout so that the task is defined at launch (required by expo-task-manager).
 * See ADR 0005.
 */
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { PermissionsAndroid, Platform } from 'react-native';

import i18n from '@/i18n';

import { addFix, initialBestState } from './best';
import { filterFix, filteredSpeedKn, initialFilterState, lastKeptAt, type Fix } from './filter';
import { idleSession, type SessionState } from './types';

export const SPEED_TASK = 'sillage-speed-tracking';

export const isSessionSupported = true;

function locationTaskOptions(): Location.LocationTaskOptions {
  return {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 1000,
    distanceInterval: 0,
    activityType: Location.ActivityType.OtherNavigation,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: i18n.t('app.name'),
      notificationBody: i18n.t('speed.notification.body'),
      killServiceOnDestroy: true,
    },
  };
}

let session: SessionState = idleSession;
let filter = initialFilterState;
let best = initialBestState;
const listeners = new Set<() => void>();

function setSession(next: SessionState): void {
  session = next;
  listeners.forEach((listener) => listener());
}

function isActive(): boolean {
  return session.status === 'starting' || session.status === 'tracking';
}

export function getSessionSnapshot(): SessionState {
  return session;
}

export function subscribeToSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function stopLocationUpdates(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(SPEED_TASK)) {
    await Location.stopLocationUpdatesAsync(SPEED_TASK);
  }
}

function toFix({ coords, timestamp }: Location.LocationObject): Fix {
  return { speed: coords.speed, accuracy: coords.accuracy, timestamp };
}

/** Feeds a batch of locations through the filter and publishes the new speed and bests. */
export function handleLocations(locations: readonly Location.LocationObject[], now: number): void {
  const before = filter;
  for (const location of locations) {
    const next = filterFix(filter, toFix(location), now).state;
    const kept = next === filter ? undefined : next.kept.at(-1);
    if (kept !== undefined) {
      best = addFix(best, kept);
    }
    filter = next;
  }
  if (filter !== before) {
    setSession({
      ...session,
      speedKn: filteredSpeedKn(filter),
      lastKeptAt: lastKeptAt(filter),
      bests: best.bests,
    });
  }
}

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  SPEED_TASK,
  async ({ data, error }) => {
    // Updates without a session in this JS runtime are left over from a killed app: stop them.
    if (!isActive()) {
      // May race with the stop of `stopSession`, which reports its own failures: nothing to report here.
      await stopLocationUpdates().catch(() => {});
      return;
    }
    if (error !== null || data === undefined) {
      return;
    }
    handleLocations(data.locations, Date.now());
  },
);

/** Android 13 (API 33) made notifications a runtime permission. */
const ANDROID_NOTIFICATION_PERMISSION_API = 33;

/**
 * Android 13+: the foreground service notification shows in the drawer only with the notification
 * permission. Tracking works without it, so a refusal or a failed request does not stop the session.
 */
async function requestNotificationPermission(): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version < ANDROID_NOTIFICATION_PERMISSION_API) {
    return;
  }
  try {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  } catch {
    // Optional permission: the session runs without the notification in the drawer.
  }
}

/**
 * Starts a session. Must be called while the app is in the foreground (user action).
 * Requests the "while in use" location permission only, and on Android 13+ the notification
 * permission for the foreground service notification.
 */
export async function startSession(): Promise<void> {
  if (isActive()) {
    return;
  }
  filter = initialFilterState;
  best = initialBestState;
  setSession({ ...idleSession, status: 'starting' });

  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      setSession({ ...idleSession, status: 'denied' });
      return;
    }
    await requestNotificationPermission();
    await Location.startLocationUpdatesAsync(SPEED_TASK, locationTaskOptions());
    setSession({ ...session, status: 'tracking', startedAt: Date.now() });
  } catch {
    setSession({ ...idleSession, status: 'error' });
    await stopSessionUpdates();
  }
}

async function stopSessionUpdates(): Promise<void> {
  try {
    await stopLocationUpdates();
  } catch {
    setSession({ ...idleSession, status: 'error', bests: session.bests });
  }
}

/** Stops the session. Only the best speeds are kept, in memory, until the next start. */
export async function stopSession(): Promise<void> {
  filter = initialFilterState;
  setSession({ ...idleSession, bests: session.bests });
  await stopSessionUpdates();
}

// A fresh JS runtime has no session: updates still registered come from a killed app,
// that the task manager restores at launch. Stop them so that nothing restarts tracking.
void stopSessionUpdates();
