/**
 * The sessions saved on the phone (ADR 0020), an external store like the speed session.
 *
 * The calls are synchronous: a session is written in one go when it stops, and nothing can run in the middle
 * of its transaction.
 */
import { getRandomBytes } from 'expo-crypto';
import KeyValueStore from 'expo-sqlite/kv-store';

import { isBoatType, type BoatType } from '@/sessions/boat-types';
import { getDatabase } from '@/sessions/database';
import {
  SESSION_SOURCES,
  type NewSession,
  type SavedSession,
  type SavedSessions,
  type SessionOrigin,
  type TrackPoint,
} from '@/sessions/types';
import { UUID_RANDOM_BYTES, uuidV7 } from '@/sessions/uuid';

export const isStorageSupported = true;

const LAST_BOAT_TYPE_KEY = 'last-boat-type';

type SessionRow = {
  id: string;
  profile_id: string | null;
  boat_type: string;
  started_at: number;
  ended_at: number;
  best_100m: number | null;
  best_500m: number | null;
  best_1000m: number | null;
  best_1nm: number | null;
  uploaded_at: number | null;
  ranked: number;
  source: string;
  device: string | null;
};

type Snapshot = {
  profileId: string | null;
  saved: SavedSessions;
  /** The deletions that the API doesn't know yet. */
  deletedIds: ReadonlySet<string>;
};

/** What was read last, until the next write. */
let cache: Snapshot | null = null;
const listeners = new Set<() => void>();

function publish(): void {
  cache = null;
  listeners.forEach((listener) => listener());
}

export function subscribeToSavedSessions(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function toSession(row: SessionRow): SavedSession {
  return {
    id: row.id,
    profileId: row.profile_id,
    boatType: isBoatType(row.boat_type) ? row.boat_type : 'other',
    startedAt: row.started_at,
    endedAt: row.ended_at,
    bests: {
      100: row.best_100m,
      500: row.best_500m,
      1000: row.best_1000m,
      1852: row.best_1nm,
    },
    isUploaded: row.uploaded_at !== null,
    isRanked: row.ranked !== 0,
    source: SESSION_SOURCES.find((source) => source === row.source) ?? 'phone',
    device: row.device,
  };
}

function readSnapshot(profileId: string | null): Snapshot {
  try {
    const db = getDatabase();
    const rows = db.getAllSync<SessionRow>(
      // `IS` also finds the sessions without a sailor.
      'SELECT * FROM speed_session WHERE profile_id IS ? ORDER BY started_at DESC, id DESC',
      [profileId],
    );
    const deleted = db.getAllSync<{ id: string }>(
      'SELECT id FROM deleted_session WHERE profile_id = ?',
      [profileId],
    );

    return {
      profileId,
      saved: { status: 'ready', sessions: rows.map(toSession) },
      deletedIds: new Set(deleted.map(({ id }) => id)),
    };
  } catch {
    return { profileId, saved: { status: 'error' }, deletedIds: new Set() };
  }
}

function getSnapshot(profileId: string | null): Snapshot {
  if (cache === null || cache.profileId !== profileId) {
    cache = readSnapshot(profileId);
  }

  return cache;
}

/** The sessions of a sailor, the newest first. Null: those recorded without login. */
export function getSavedSessions(profileId: string | null): SavedSessions {
  return getSnapshot(profileId).saved;
}

/** The ids of the sessions deleted by a sailor, that the API can still have (ADR 0020). */
export function getDeletedIds(profileId: string | null): ReadonlySet<string> {
  return getSnapshot(profileId).deletedIds;
}

/** Writes a measurement with its whole track, or nothing. Throws when it fails. */
export function saveSession(session: NewSession, track: readonly TrackPoint[]): void {
  insert(uuidV7(session.startedAt, getRandomBytes(UUID_RANDOM_BYTES)), session, track, {
    source: 'phone',
    device: null,
  });
}

/** Writes an import with its whole track, or nothing. Throws when it fails, and when its id is already there. */
export function saveImportedSession(
  id: string,
  session: NewSession,
  track: readonly TrackPoint[],
  origin: SessionOrigin = { source: 'file', device: null },
): void {
  insert(id, session, track, origin);
}

function insert(
  id: string,
  session: NewSession,
  track: readonly TrackPoint[],
  { source, device }: SessionOrigin,
): void {
  const { bests } = session;
  const points = track.map((point) => [
    point.timestamp,
    point.latitude,
    point.longitude,
    point.speed,
    point.accuracy,
  ]);
  const db = getDatabase();

  db.withTransactionSync(() => {
    db.runSync(
      `INSERT INTO speed_session
        (id, profile_id, boat_type, started_at, ended_at, best_100m, best_500m, best_1000m, best_1nm,
          source, device)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        session.profileId,
        session.boatType,
        session.startedAt,
        session.endedAt,
        bests[100],
        bests[500],
        bests[1000],
        bests[1852],
        source,
        device,
      ],
    );
    // One call for the thousands of points of a session, instead of one per point.
    db.runSync(
      `INSERT INTO fix (session_id, timestamp, latitude, longitude, speed, accuracy)
        SELECT ?, value ->> 0, value ->> 1, value ->> 2, value ->> 3, value ->> 4 FROM json_each(?)`,
      [id, JSON.stringify(points)],
    );
  });
  publish();
}

/**
 * The sessions of a sailor to send to the API, the oldest first. A file can be imported again before the API has deleted
 * the former session, which has the same id: it isn't here yet. Throws when it fails.
 */
export function getUnsentSessions(profileId: string): SavedSession[] {
  return getDatabase()
    .getAllSync<SessionRow>(
      `SELECT * FROM speed_session WHERE profile_id = ? AND uploaded_at IS NULL
        AND id NOT IN (SELECT id FROM deleted_session)
        ORDER BY started_at, id`,
      [profileId],
    )
    .map(toSession);
}

/** The points of a session, in time order. Throws when it fails. */
export function getTrack(sessionId: string): TrackPoint[] {
  // One row for the thousands of points of a session, as in `saveSession`.
  const row = getDatabase().getFirstSync<{ points: string }>(
    `SELECT json_group_array(json_array(timestamp, latitude, longitude, speed, accuracy)) AS points
      FROM (SELECT * FROM fix WHERE session_id = ? ORDER BY timestamp)`,
    [sessionId],
  );
  const points: [number, number, number, number, number | null][] = JSON.parse(row?.points ?? '[]');

  return points.map(([timestamp, latitude, longitude, speed, accuracy]) => ({
    timestamp,
    latitude,
    longitude,
    speed,
    accuracy,
  }));
}

/**
 * The API has the session. `known` is what it has: another phone can have sent the same import before, and the first
 * version wins (ADR 0027). Nothing changes when the session was deleted meanwhile: a new import of the same file must be
 * sent after the deletion. Throws when it fails.
 */
export function markUploaded(
  sessionId: string,
  known: Pick<SavedSession, 'boatType' | 'isRanked'> | null = null,
): void {
  getDatabase().runSync(
    `UPDATE speed_session
      SET uploaded_at = ?, boat_type = coalesce(?, boat_type), ranked = coalesce(?, ranked)
      WHERE id = ? AND id NOT IN (SELECT id FROM deleted_session)`,
    [
      Date.now(),
      known?.boatType ?? null,
      known === null ? null : Number(known.isRanked),
      sessionId,
    ],
  );
  publish();
}

/** The API has taken the session out of the rankings, or put it back. Throws when it fails. */
export function markRanked(sessionId: string, isRanked: boolean): void {
  getDatabase().runSync('UPDATE speed_session SET ranked = ? WHERE id = ?', [
    isRanked ? 1 : 0,
    sessionId,
  ]);
  publish();
}

/** Gives the sessions recorded without login to a sailor (ADR 0020). Throws when it fails. */
export function adoptSessions(profileId: string): void {
  const { changes } = getDatabase().runSync(
    'UPDATE speed_session SET profile_id = ? WHERE profile_id IS NULL',
    [profileId],
  );
  if (changes > 0) {
    publish();
  }
}

/**
 * Deletes a session and its track, and remembers to tell the API (ADR 0020), or does nothing. A session that looks unsent
 * can be on the API: the answer can be lost. One without a sailor was never sent. Throws when it fails.
 */
export function deleteSession(sessionId: string): void {
  const db = getDatabase();
  db.withTransactionSync(() => {
    db.runSync(
      `INSERT OR IGNORE INTO deleted_session (id, profile_id)
        SELECT id, profile_id FROM speed_session WHERE id = ? AND profile_id IS NOT NULL`,
      [sessionId],
    );
    db.runSync('DELETE FROM speed_session WHERE id = ?', [sessionId]);
  });
  publish();
}

/** The API doesn't have the deleted session any more. Throws when it fails. */
export function forgetDeletion(sessionId: string): void {
  getDatabase().runSync('DELETE FROM deleted_session WHERE id = ?', [sessionId]);
  publish();
}

/** Deletes the sessions of a sailor and their tracks, with the deletions to send. Throws when it fails. */
export function deleteSessionsOf(profileId: string): void {
  const db = getDatabase();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM speed_session WHERE profile_id = ?', [profileId]);
    db.runSync('DELETE FROM deleted_session WHERE profile_id = ?', [profileId]);
  });
  publish();
}

/** The boat type of the last start on this phone, null before the first one. */
export function getLastBoatType(): BoatType | null {
  try {
    const stored = KeyValueStore.getItemSync(LAST_BOAT_TYPE_KEY);

    return isBoatType(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function setLastBoatType(boatType: BoatType): void {
  try {
    KeyValueStore.setItemSync(LAST_BOAT_TYPE_KEY, boatType);
  } catch {
    // Only a shortcut for the next start: the session doesn't depend on it.
  }
}
