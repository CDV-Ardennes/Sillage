/**
 * Speed tracking session: GPS updates through a background location task, filtered, kept in memory until the
 * stop, then saved on the phone.
 *
 * Imported from the root layout so that the task is defined at launch (required by expo-task-manager).
 * See ADR 0005 and 0020.
 */
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { PermissionsAndroid, Platform } from 'react-native';

import i18n from '@/i18n';
import { saveSession, setLastBoatType } from '@/sessions/storage';
import type { TrackPoint } from '@/sessions/types';

import { addFix, initialBestState } from './best';
import { filterFix, filteredSpeedKn, initialFilterState, lastKeptAt, type Fix } from './filter';
import { idleSession, type SessionOutcome, type SessionSetup, type SessionState } from './types';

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
/** Set at the start of the running session. */
let setup: SessionSetup | null = null;
/** Every fix kept by the filter since the start. */
let track: TrackPoint[] = [];
const listeners = new Set<() => void>();

function setSession(next: SessionState): void {
  session = next;
  listeners.forEach((listener) => listener());
}

/** A measurement is starting or running. */
export function isMeasuring(): boolean {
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
  // iOS gives fractions of a millisecond. Rounded before the filter, which drops two fixes at the same time.
  return { speed: coords.speed, accuracy: coords.accuracy, timestamp: Math.round(timestamp) };
}

/** Feeds a batch of locations through the filter and publishes the new speed and bests. */
export function handleLocations(locations: readonly Location.LocationObject[], now: number): void {
  const before = filter;
  for (const location of locations) {
    const next = filterFix(filter, toFix(location), now).state;
    const kept = next === filter ? undefined : next.kept.at(-1);
    if (kept !== undefined) {
      best = addFix(best, kept);
      const { latitude, longitude } = location.coords;
      track.push({ ...kept, latitude, longitude });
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
    if (!isMeasuring()) {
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
export async function startSession(chosen: SessionSetup): Promise<void> {
  if (isMeasuring()) {
    return;
  }
  setLastBoatType(chosen.boatType);
  setup = chosen;
  track = [];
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
    if (session.status !== 'starting') {
      // Stopped meanwhile, by a logout.
      await stopSessionUpdates();
      return;
    }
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
    setSession({ ...idleSession, status: 'error' });
  }
}

function save(chosen: SessionSetup, startedAt: number, endedAt: number): SessionOutcome {
  if (track.length === 0) {
    return 'empty';
  }
  try {
    saveSession({ ...chosen, startedAt, endedAt, bests: session.bests }, track);

    return 'saved';
  } catch {
    return 'failed';
  }
}

/** Stops the session, saves it on the phone and publishes its result. */
export async function stopSession(): Promise<void> {
  const { startedAt, bests } = session;
  let { result } = session;
  if (setup !== null && startedAt !== null) {
    const endedAt = Date.now();
    result = {
      boatType: setup.boatType,
      durationMs: Math.max(0, endedAt - startedAt),
      bests,
      outcome: save(setup, startedAt, endedAt),
    };
  }
  setup = null;
  track = [];
  filter = initialFilterState;
  setSession({ ...idleSession, result });
  // After a failure, the task stops the updates when it receives the next one.
  await stopLocationUpdates().catch(() => {});
}

/** The sailor has read the result. */
export function dismissResult(): void {
  if (session.result !== null) {
    setSession({ ...session, result: null });
  }
}

// A fresh JS runtime has no session: updates still registered come from a killed app,
// that the task manager restores at launch. Stop them so that nothing restarts tracking.
void stopSessionUpdates();
