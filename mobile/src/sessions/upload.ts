/**
 * Sends the sessions of the sailor to the API (ADR 0021), and their deletions (ADR 0031), without any action from them:
 * after the stop, at launch, after a login, when the network comes back, and when the app comes back to the screen.
 *
 * The API knows a session by the UUID made on the phone, so sending it again is always safe. So is deleting it again.
 */
import { addNetworkStateListener, getNetworkStateAsync, NetworkStateType } from 'expo-network';
import { AppState } from 'react-native';

import { ApiError, request } from '@/api/client';
import { getAuthSnapshot, subscribeToAuth } from '@/auth/session';
import { forgetActivity, syncGarmin } from '@/garmin/sync';
import { isBoatType } from '@/sessions/boat-types';
import {
  adoptSessions,
  forgetDeletion,
  getDeletedIds,
  getTrack,
  getUnsentSessions,
  markUploaded,
  subscribeToSavedSessions,
} from '@/sessions/storage';
import type { SavedSession } from '@/sessions/types';

/** After a failure with a network: an error of the API, or a weak signal. */
const RETRY_DELAY_MS = 60_000;
/** Long: a day on the water is about 3 MB, and the signal of a lake is often weak. */
const TIMEOUT_MS = 5 * 60_000;
/** Nothing to send: a deletion must not hold the sessions for long. */
const DELETION_TIMEOUT_MS = 30_000;

let isRunning = false;
let isAskedAgain = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let sending: { profileId: string; controller: AbortController } | null = null;
/** The sessions that the API refuses. Sending them again would change nothing: they wait for the next launch. */
const refused = new Set<string>();

function currentProfileId(): string | null {
  const auth = getAuthSnapshot();

  return auth.status === 'loggedIn' ? auth.profile.id : null;
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;

  return Math.round(value * factor) / factor;
}

/** The body of `PUT /api/speed_sessions/{id}`. */
function toBody(session: SavedSession): object {
  return {
    boatType: session.boatType,
    source: session.source,
    startedAt: new Date(session.startedAt).toISOString(),
    // The clock of the phone can go back during a session, and the API wants an end after the start.
    endedAt: new Date(Math.max(session.endedAt, session.startedAt + 1)).toISOString(),
    best100m: session.bests[100],
    best500m: session.bests[500],
    best1000m: session.bests[1000],
    best1nm: session.bests[1852],
    // More decimals than a GPS has, and half the bytes of the raw numbers.
    fixes: getTrack(session.id).map((point) => ({
      time: point.timestamp,
      latitude: round(point.latitude, 7),
      longitude: round(point.longitude, 7),
      speed: round(point.speed, 3),
      accuracy: point.accuracy === null ? null : round(point.accuracy, 1),
    })),
  };
}

/** The API will never accept this session as it is. Another error can go away. */
function isRefusal(error: unknown): boolean {
  return error instanceof ApiError && [400, 404, 413, 422].includes(error.status);
}

type KnownSession = Pick<SavedSession, 'boatType' | 'isRanked'>;

/** What the API has under this id, null when its answer can't be read: the session is sent all the same. */
async function readKnownSession(response: Response): Promise<KnownSession | null> {
  const payload: unknown = await response.json().catch(() => null);
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }
  const { boatType, ranked } = payload as Record<string, unknown>;

  return isBoatType(boatType) && typeof ranked === 'boolean'
    ? { boatType, isRanked: ranked }
    : null;
}

/** Stops the request at the timeout, and when the sailor logs out. */
async function sendFor<Result>(
  profileId: string,
  timeoutMs: number,
  run: (signal: AbortSignal) => Promise<Result>,
): Promise<Result> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  sending = { profileId, controller };
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timeout);
    sending = null;
  }
}

function send(session: SavedSession, profileId: string): Promise<KnownSession | null> {
  return sendFor(profileId, TIMEOUT_MS, async (signal) =>
    readKnownSession(
      await request('PUT', `/api/speed_sessions/${session.id}`, { body: toBody(session), signal }),
    ),
  );
}

async function sendDeletion(id: string, profileId: string): Promise<void> {
  try {
    await sendFor(profileId, DELETION_TIMEOUT_MS, (signal) =>
      request('DELETE', `/api/speed_sessions/${id}`, { signal }),
    );
  } catch (error) {
    // The API has nothing to delete: the session was never sent, or the answer of a former request was lost.
    if (!(error instanceof ApiError) || error.status !== 404) {
      throw error;
    }
  }
}

/**
 * Returns the first error of the API, null without any: the other deletions are sent all the same, and so are the
 * sessions. Throws when the API can't be reached.
 */
async function sendDeletions(profileId: string): Promise<ApiError | null> {
  let failure: ApiError | null = null;
  let isGarminOld = false;
  try {
    for (const id of getDeletedIds(profileId)) {
      if (currentProfileId() !== profileId) {
        break;
      }
      try {
        await sendDeletion(id, profileId);
      } catch (error) {
        if (!(error instanceof ApiError)) {
          throw error;
        }
        failure ??= error;
        continue;
      }
      // The API doesn't know the session of another sailor: its answer says nothing of this one.
      if (currentProfileId() !== profileId) {
        break;
      }
      refused.delete(id);
      // First: the activity of the session would be offered again until the next reading.
      forgetActivity(id);
      isGarminOld = true;
      forgetDeletion(id);
    }
  } finally {
    if (isGarminOld) {
      void syncGarmin();
    }
  }

  return failure;
}

function getSessionsToSend(profileId: string): SavedSession[] {
  return getUnsentSessions(profileId).filter(({ id }) => !refused.has(id));
}

/** Throws at the first failure of a session: those left wait for the next call. */
async function sendAll(): Promise<void> {
  const profileId = currentProfileId();
  if (profileId === null) {
    return;
  }
  adoptSessions(profileId);
  if (
    (getDeletedIds(profileId).size === 0 && getSessionsToSend(profileId).length === 0) ||
    // The listener of the network calls again.
    (await getNetworkStateAsync()).type === NetworkStateType.NONE
  ) {
    return;
  }

  // First, and never during the sending of a session: the API could save the session after its deletion. A file imported
  // again also has the same id as the deleted session.
  const failure = await sendDeletions(profileId);

  for (const session of getSessionsToSend(profileId)) {
    // Logged out meanwhile: the token could be the one of another sailor.
    if (currentProfileId() !== profileId) {
      return;
    }
    // Deleted since the list was read.
    if (!getSessionsToSend(profileId).some(({ id }) => id === session.id)) {
      continue;
    }
    let known: KnownSession | null;
    try {
      known = await send(session, profileId);
    } catch (error) {
      if (!isRefusal(error)) {
        throw error;
      }
      refused.add(session.id);
      continue;
    }
    markUploaded(session.id, known);
  }
  if (failure !== null) {
    throw failure;
  }
}

/** Never throws. One call runs at a time: a call during another one makes it start again at its end. */
export async function uploadSessions(): Promise<void> {
  if (isRunning) {
    isAskedAgain = true;
    return;
  }
  isRunning = true;
  if (retryTimer !== null) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }

  let hasFailed: boolean;
  do {
    isAskedAgain = false;
    try {
      await sendAll();
      hasFailed = false;
    } catch {
      hasFailed = true;
    }
  } while (isAskedAgain);

  isRunning = false;
  if (hasFailed) {
    retryTimer = setTimeout(() => void uploadSessions(), RETRY_DELAY_MS);
  }
}

/** Sends the sessions from now on. Returns the function that stops it. */
export function startUploads(): () => void {
  let isOnline = false;
  const upload = () => void uploadSessions();

  const network = addNetworkStateListener(({ isInternetReachable = false }) => {
    // Android also tells each change of the signal.
    if (isInternetReachable && !isOnline) {
      upload();
    }
    isOnline = isInternetReachable;
  });
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      upload();
    }
  });
  const unsubscribeFromAuth = subscribeToAuth(() => {
    if (sending !== null && sending.profileId !== currentProfileId()) {
      sending.controller.abort();
    }
    upload();
  });
  const unsubscribeFromSessions = subscribeToSavedSessions(upload);
  upload();

  return () => {
    network.remove();
    appState.remove();
    unsubscribeFromAuth();
    unsubscribeFromSessions();
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  };
}
