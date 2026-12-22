/** The connection of the sailor to Garmin (ADR 0028). The tokens of Garmin stay on the API: the app never gets them. */
import { openAuthSessionAsync } from 'expo-web-browser';

import { ApiError, request } from '@/api/client';
import { GARMIN_RETURN_URL } from '@/constants/garmin';

export type GarminConnection = {
  isConnected: boolean;
  /** False: the sailor doesn't let Garmin send their activities, so nothing can be imported. */
  sharesActivities: boolean;
};

const PATH = '/api/garmin/connection';

/** The sailor has refused on the page of Garmin. */
export class GarminRefusedError extends Error {
  constructor() {
    super('The sailor refused the access');
    this.name = 'GarminRefusedError';
  }
}

export async function fetchConnection(signal?: AbortSignal): Promise<GarminConnection> {
  return readConnection(await request('GET', PATH, { signal }));
}

/**
 * Opens Garmin in the system browser. Null when the sailor closes the browser.
 *
 * The API checks that the sailor who finishes the login is the one who started it.
 */
export async function connect(): Promise<GarminConnection | null> {
  let url: string;
  try {
    url = await readLoginUrl(await request('POST', PATH));
  } catch (error) {
    // Already connected on another phone.
    if (error instanceof ApiError && error.status === 409) {
      return fetchConnection();
    }
    throw error;
  }
  const result = await openAuthSessionAsync(url, GARMIN_RETURN_URL);
  if (result.type !== 'success') {
    return null;
  }
  const parameters = new URL(result.url).searchParams;
  const code = parameters.get('code');
  const state = parameters.get('state');
  if (code === null || state === null) {
    throw new GarminRefusedError();
  }

  return readConnection(await request('PUT', PATH, { body: { code, state } }));
}

export async function disconnect(): Promise<void> {
  await request('DELETE', PATH);
}

async function readLoginUrl(response: Response): Promise<string> {
  const payload: unknown = await response.json();
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('url' in payload) ||
    typeof payload.url !== 'string'
  ) {
    throw new Error(`${PATH} answered an unexpected payload`);
  }

  return payload.url;
}

async function readConnection(response: Response): Promise<GarminConnection> {
  const payload: unknown = await response.json();
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('connected' in payload) ||
    typeof payload.connected !== 'boolean' ||
    !('activitiesShared' in payload) ||
    typeof payload.activitiesShared !== 'boolean'
  ) {
    throw new Error(`${PATH} answered an unexpected payload`);
  }

  return { isConnected: payload.connected, sharesActivities: payload.activitiesShared };
}
