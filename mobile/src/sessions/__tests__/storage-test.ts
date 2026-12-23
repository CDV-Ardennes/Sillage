import type * as Storage from '@/sessions/storage';
import type { NewSession, TrackPoint } from '@/sessions/types';

import {
  execute,
  failSqlite,
  mockKeyValueStore,
  mockSqlite,
  query,
  resetSqlite,
  setKeyValue,
} from './sqlite-mock';

let mockRandom = 0;

// Not `jest.requireActual` in the factories: each launch would get another phone.
jest.mock('expo-sqlite', () => mockSqlite);
jest.mock('expo-sqlite/kv-store', () => mockKeyValueStore);
jest.mock('expo-crypto', () => ({
  getRandomBytes: (size: number) => new Uint8Array(size).fill((mockRandom += 1)),
}));

let storage: typeof Storage;

/** A launch of the app: the memory is empty, the files of the phone stay. */
function launch(): void {
  jest.isolateModules(() => {
    storage = jest.requireActual('@/sessions/storage');
  });
}

const T0 = 1_766_300_000_000;

function session(changes: Partial<NewSession> = {}): NewSession {
  return {
    profileId: 'camille',
    boatType: 'wingfoil',
    startedAt: T0,
    endedAt: T0 + 60_000,
    bests: { 100: 12.34, 500: 10.5, 1000: null, 1852: null },
    ...changes,
  };
}

const track: TrackPoint[] = [
  { timestamp: T0 + 1000, latitude: 49.77, longitude: 4.72, speed: 5.25, accuracy: 4 },
  { timestamp: T0 + 2000, latitude: 49.7701, longitude: 4.7201, speed: 5.5, accuracy: 3.5 },
];

function saved(profileId: string | null) {
  const result = storage.getSavedSessions(profileId);
  if (result.status !== 'ready') {
    throw new Error('The sessions could not be read');
  }
  return result.sessions;
}

beforeEach(() => {
  resetSqlite();
  launch();
});

describe('sessions', () => {
  it('has none on a new phone', () => {
    expect(storage.getSavedSessions('camille')).toEqual({ status: 'ready', sessions: [] });
    expect(query('PRAGMA user_version')).toEqual([{ user_version: 6 }]);
  });

  it('are still there after a restart, with their track', () => {
    storage.saveSession(session(), track);
    launch();

    const [found, ...others] = saved('camille');
    expect(others).toEqual([]);
    expect(found).toEqual({
      ...session(),
      isUploaded: false,
      isRanked: true,
      source: 'phone',
      device: null,
      id: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-/),
    });
    expect(query('SELECT * FROM fix')).toEqual(
      track.map((point) => ({ session_id: found.id, ...point })),
    );
  });

  it('come with the newest first', () => {
    for (const day of [1, 3, 2]) {
      const startedAt = T0 + day * 86_400_000;
      storage.saveSession(session({ startedAt, endedAt: startedAt + 1000 }), track);
    }

    expect(saved('camille').map(({ startedAt }) => (startedAt - T0) / 86_400_000)).toEqual([
      3, 2, 1,
    ]);
  });

  it('belong to one sailor, or to nobody without login', () => {
    storage.saveSession(session({ boatType: 'windsurf' }), track);
    storage.saveSession(session({ boatType: 'kitefoil', profileId: 'dominique' }), track);
    storage.saveSession(session({ boatType: 'offshore', profileId: null }), track);

    expect(saved('camille').map(({ boatType }) => boatType)).toEqual(['windsurf']);
    expect(saved('dominique').map(({ boatType }) => boatType)).toEqual(['kitefoil']);
    expect(saved(null).map(({ boatType }) => boatType)).toEqual(['offshore']);
  });

  it('keep the same list until a write, then tell the screens', () => {
    const listener = jest.fn();
    const unsubscribe = storage.subscribeToSavedSessions(listener);
    const before = storage.getSavedSessions('camille');
    expect(storage.getSavedSessions('camille')).toBe(before);

    storage.saveSession(session(), track);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(saved('camille')).toHaveLength(1);

    unsubscribe();
    storage.saveSession(session(), track);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('are saved with the whole track or not at all', () => {
    failSqlite('INSERT INTO fix');
    expect(() => storage.saveSession(session(), track)).toThrow('disk full');
    failSqlite(null);

    expect(saved('camille')).toEqual([]);
    expect(query('SELECT * FROM speed_session')).toEqual([]);
  });

  it('of one sailor are deleted with their tracks', () => {
    storage.saveSession(session(), track);
    storage.saveSession(session({ profileId: 'dominique' }), track);
    storage.saveSession(session({ profileId: null }), track);

    storage.deleteSessionsOf('camille');

    expect(saved('camille')).toEqual([]);
    expect(saved('dominique')).toHaveLength(1);
    expect(saved(null)).toHaveLength(1);
    expect(query('SELECT * FROM fix')).toHaveLength(2 * track.length);
  });

  it('wait for the API until they are marked, the oldest first', () => {
    storage.saveSession(session({ startedAt: T0 + 5000, boatType: 'kitefoil' }), track);
    storage.saveSession(session({ boatType: 'windsurf' }), track);
    storage.saveSession(session({ profileId: 'dominique' }), track);
    const [first, second, ...others] = storage.getUnsentSessions('camille');
    expect([first.boatType, second.boatType, others]).toEqual(['windsurf', 'kitefoil', []]);
    const listener = jest.fn();
    storage.subscribeToSavedSessions(listener);

    storage.markUploaded(first.id);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(storage.getUnsentSessions('camille')).toEqual([second]);
    launch();
    expect(saved('camille').map(({ isUploaded }) => isUploaded)).toEqual([false, true]);
  });

  it('give their track back in time order', () => {
    storage.saveSession(session(), track);
    storage.saveSession(session(), track.slice(1));
    const [first] = storage.getUnsentSessions('camille');

    expect(storage.getTrack(first.id)).toEqual(track);
    expect(storage.getTrack('unknown')).toEqual([]);
  });

  it('recorded without login go to the first sailor', () => {
    storage.saveSession(session({ profileId: null }), track);
    storage.saveSession(session({ profileId: 'dominique' }), track);
    const listener = jest.fn();
    storage.subscribeToSavedSessions(listener);

    storage.adoptSessions('camille');
    storage.adoptSessions('dominique');

    expect(saved(null)).toEqual([]);
    expect(saved('camille')).toHaveLength(1);
    expect(saved('dominique')).toHaveLength(1);
    // The second call changed nothing.
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('of the first version of the database stay, and wait for the API', () => {
    storage.saveSession(session(), track);
    execute('DROP TABLE deleted_session');
    execute('ALTER TABLE speed_session DROP COLUMN device');
    execute('ALTER TABLE speed_session DROP COLUMN source');
    execute('ALTER TABLE speed_session DROP COLUMN ranked');
    execute('ALTER TABLE speed_session DROP COLUMN uploaded_at');
    execute('PRAGMA user_version = 1');
    launch();

    expect(saved('camille')).toEqual([expect.objectContaining({ isUploaded: false })]);
    expect(query('PRAGMA user_version')).toEqual([{ user_version: 6 }]);
    expect(query('SELECT * FROM fix')).toHaveLength(track.length);
  });

  it('of the second version of the database are in the rankings', () => {
    storage.saveSession(session(), track);
    storage.markUploaded(saved('camille')[0].id);
    execute('DROP TABLE deleted_session');
    execute('ALTER TABLE speed_session DROP COLUMN device');
    execute('ALTER TABLE speed_session DROP COLUMN source');
    execute('ALTER TABLE speed_session DROP COLUMN ranked');
    execute('PRAGMA user_version = 2');
    launch();

    expect(saved('camille')).toEqual([
      expect.objectContaining({ isUploaded: true, isRanked: true }),
    ]);
    expect(query('PRAGMA user_version')).toEqual([{ user_version: 6 }]);
  });

  it('of the third version of the database keep their points, and come from the phone', () => {
    storage.saveSession(session(), track);
    storage.saveSession(session({ profileId: 'dominique' }), track);
    execute('DROP TABLE deleted_session');
    execute('ALTER TABLE speed_session DROP COLUMN device');
    execute('ALTER TABLE speed_session DROP COLUMN source');
    execute('ALTER TABLE fix RENAME TO former_fix');
    execute(`CREATE TABLE fix (session_id TEXT NOT NULL REFERENCES speed_session (id) ON DELETE CASCADE,
      timestamp INTEGER NOT NULL, latitude REAL NOT NULL, longitude REAL NOT NULL, speed REAL NOT NULL,
      accuracy REAL NOT NULL, PRIMARY KEY (session_id, timestamp)) WITHOUT ROWID`);
    execute('INSERT INTO fix SELECT * FROM former_fix');
    execute('DROP TABLE former_fix');
    execute('PRAGMA user_version = 3');
    launch();

    const [found] = saved('camille');
    expect(found.source).toBe('phone');
    expect(storage.getTrack(found.id)).toEqual(track);
    expect(query('PRAGMA user_version')).toEqual([{ user_version: 6 }]);

    storage.deleteSessionsOf('camille');
    expect(query('SELECT * FROM fix')).toHaveLength(track.length);
  });

  it('can come from a file, under a given id and without accuracy', () => {
    const recorded = track.map((point) => ({ ...point, accuracy: null }));
    storage.saveImportedSession('from-a-file', session(), recorded);
    launch();

    expect(saved('camille')).toEqual([
      {
        ...session(),
        id: 'from-a-file',
        source: 'file',
        device: null,
        isUploaded: false,
        isRanked: true,
      },
    ]);
    expect(storage.getTrack('from-a-file')).toEqual(recorded);
    expect(() => storage.saveImportedSession('from-a-file', session(), recorded)).toThrow();
    expect(saved('camille')).toHaveLength(1);
  });

  it('of the fourth version of the database keep their source, without a watch', () => {
    storage.saveImportedSession('from-a-file', session(), track);
    execute('DROP TABLE deleted_session');
    execute('ALTER TABLE speed_session DROP COLUMN device');
    execute('PRAGMA user_version = 4');
    launch();

    expect(saved('camille')).toEqual([expect.objectContaining({ source: 'file', device: null })]);
    expect(query('PRAGMA user_version')).toEqual([{ user_version: 6 }]);
  });

  it('can come from Garmin, with the model of the watch', () => {
    storage.saveImportedSession('from-garmin', session(), track, {
      source: 'garmin',
      device: 'fenix 8',
    });

    expect(saved('camille')).toEqual([
      expect.objectContaining({ id: 'from-garmin', source: 'garmin', device: 'fenix 8' }),
    ]);
  });

  it('of the fifth version of the database can be deleted', () => {
    storage.saveSession(session(), track);
    execute('DROP TABLE deleted_session');
    execute('PRAGMA user_version = 5');
    launch();

    const [{ id }] = saved('camille');
    storage.deleteSession(id);
    expect(saved('camille')).toEqual([]);
    expect(query('PRAGMA user_version')).toEqual([{ user_version: 6 }]);
  });

  it('take what the API already has', () => {
    storage.saveSession(session({ boatType: 'windsurf' }), track);
    const [{ id }] = saved('camille');

    storage.markUploaded(id, { boatType: 'windfoil', isRanked: false });

    expect(saved('camille')).toEqual([
      expect.objectContaining({ boatType: 'windfoil', isRanked: false, isUploaded: true }),
    ]);
  });

  it('remember if they are in the rankings', () => {
    storage.saveSession(session(), track);
    const [{ id }] = saved('camille');
    const listener = jest.fn();
    storage.subscribeToSavedSessions(listener);

    storage.markRanked(id, false);
    expect(listener).toHaveBeenCalledTimes(1);
    launch();
    expect(saved('camille')[0].isRanked).toBe(false);

    storage.markRanked(id, true);
    expect(saved('camille')[0].isRanked).toBe(true);
  });

  it('are deleted with their track, and the API is told later', () => {
    storage.saveSession(session(), track);
    storage.saveSession(session({ startedAt: T0 + 5000 }), track);
    const [other, { id }] = saved('camille');
    const listener = jest.fn();
    storage.subscribeToSavedSessions(listener);

    storage.deleteSession(id);

    expect(listener).toHaveBeenCalledTimes(1);
    launch();
    expect(saved('camille')).toEqual([other]);
    expect(query('SELECT DISTINCT session_id FROM fix')).toEqual([{ session_id: other.id }]);
    expect([...storage.getDeletedIds('camille')]).toEqual([id]);
    expect([...storage.getDeletedIds('dominique')]).toEqual([]);

    storage.forgetDeletion(id);
    expect([...storage.getDeletedIds('camille')]).toEqual([]);
  });

  it('without a sailor are only deleted from the phone', () => {
    storage.saveSession(session({ profileId: null }), track);

    storage.deleteSession(saved(null)[0].id);

    expect(saved(null)).toEqual([]);
    expect(query('SELECT * FROM fix')).toEqual([]);
    expect(query('SELECT * FROM deleted_session')).toEqual([]);
  });

  it('stay when they cannot be deleted', () => {
    storage.saveSession(session(), track);
    const [{ id }] = saved('camille');

    failSqlite('DELETE FROM speed_session');
    expect(() => storage.deleteSession(id)).toThrow('disk full');
    failSqlite(null);

    launch();
    expect(saved('camille')).toHaveLength(1);
    expect(storage.getDeletedIds('camille').size).toBe(0);
  });

  it('imported again wait until the API has deleted the former one', () => {
    storage.saveImportedSession('from-a-file', session(), track);
    storage.deleteSession('from-a-file');
    storage.saveImportedSession('from-a-file', session(), track);
    expect(storage.getUnsentSessions('camille')).toEqual([]);

    // The end of a sending that started before the deletion.
    storage.markUploaded('from-a-file');
    expect(saved('camille')[0].isUploaded).toBe(false);

    storage.forgetDeletion('from-a-file');
    expect(storage.getUnsentSessions('camille')).toHaveLength(1);
  });

  it('of one sailor are deleted with the deletions to send', () => {
    for (const profileId of ['camille', 'dominique']) {
      storage.saveSession(session({ profileId }), track);
      storage.deleteSession(saved(profileId)[0].id);
    }

    storage.deleteSessionsOf('camille');

    expect(storage.getDeletedIds('camille').size).toBe(0);
    expect(storage.getDeletedIds('dominique').size).toBe(1);
  });

  it('report a database that cannot be opened, and work once it can', () => {
    failSqlite('CREATE TABLE');
    expect(storage.getSavedSessions('camille')).toEqual({ status: 'error' });
    expect(query('PRAGMA user_version')).toEqual([{ user_version: 0 }]);

    failSqlite(null);
    storage.saveSession(session(), track);
    expect(saved('camille')).toHaveLength(1);
  });
});

describe('last boat type', () => {
  it('is unknown on a new phone', () => {
    expect(storage.getLastBoatType()).toBeNull();
  });

  it('is remembered after a restart', () => {
    storage.setLastBoatType('dinghy_double');
    launch();

    expect(storage.getLastBoatType()).toBe('dinghy_double');
  });

  it('ignores a type that does not exist', () => {
    setKeyValue('last-boat-type', 'submarine');

    expect(storage.getLastBoatType()).toBeNull();
  });
});
