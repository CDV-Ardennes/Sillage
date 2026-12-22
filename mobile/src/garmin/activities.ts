/** The activities that Garmin sent to the API and that aren't imported (ADR 0028). */
import { fetchCollection, request } from '@/api/client';
import type { TrackPoint } from '@/sessions/types';

export type GarminActivity = {
  /** Made by the API: the session must have the same id, so that the API stops offering the activity. */
  id: string;
  /** Code of the API, such as `sailing`. */
  sport: string;
  /** Model of the watch. */
  device: string | null;
  /** Meters. */
  distance: number | null;
  /** Milliseconds since epoch. */
  startedAt: number;
  endedAt: number;
  isIgnored: boolean;
};

const PATH = '/api/garmin/activities';

type Payload = {
  id: string;
  sport: string;
  device: string | null;
  distance: number | null;
  startedAt: string;
  endedAt: string;
  ignored: boolean;
};

function isPayload(value: unknown): value is Payload {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { id, sport, device, distance, startedAt, endedAt, ignored } = value as Record<
    string,
    unknown
  >;

  return (
    typeof id === 'string' &&
    typeof sport === 'string' &&
    (device === null || typeof device === 'string') &&
    (distance === null || typeof distance === 'number') &&
    typeof startedAt === 'string' &&
    !Number.isNaN(Date.parse(startedAt)) &&
    typeof endedAt === 'string' &&
    !Number.isNaN(Date.parse(endedAt)) &&
    typeof ignored === 'boolean'
  );
}

/** The newest first, the ignored ones included. */
export async function fetchActivities(signal?: AbortSignal): Promise<GarminActivity[]> {
  const activities = await fetchCollection(PATH, isPayload, signal);

  return activities.map(({ id, sport, device, distance, startedAt, endedAt, ignored }) => ({
    id,
    sport,
    device,
    distance,
    startedAt: Date.parse(startedAt),
    endedAt: Date.parse(endedAt),
    isIgnored: ignored,
  }));
}

type FixPayload = {
  time: number;
  latitude: number;
  longitude: number;
  speed: number;
  accuracy: number | null;
};

function isFix(value: unknown): value is FixPayload {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { time, latitude, longitude, speed, accuracy } = value as Record<string, unknown>;

  return (
    typeof time === 'number' &&
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    typeof speed === 'number' &&
    (accuracy === null || typeof accuracy === 'number')
  );
}

/** The points as the watch recorded them, before the filter. */
export async function fetchPoints(id: string): Promise<TrackPoint[]> {
  const response = await request('GET', `${PATH}/${id}`);
  const payload: unknown = await response.json();
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('fixes' in payload) ||
    !Array.isArray(payload.fixes) ||
    !payload.fixes.every(isFix)
  ) {
    throw new Error(`${PATH}/${id} answered an unexpected payload`);
  }

  return payload.fixes.map(({ time, latitude, longitude, speed, accuracy }) => ({
    timestamp: time,
    latitude,
    longitude,
    speed,
    accuracy,
  }));
}

/** An ignored activity isn't offered, until the sailor brings it back. */
export async function sendIgnored(id: string, isIgnored: boolean): Promise<void> {
  await request('PATCH', `${PATH}/${id}`, { body: { ignored: isIgnored } });
}
