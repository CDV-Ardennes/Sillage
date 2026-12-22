import { strToU8, zipSync } from 'fflate';

import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { MAX_POINTS } from '@/constants/imports';
import { pickFiles } from '@/imports/files';
import type { Recording } from '@/imports/fit';
import { toFoundSession } from '@/imports/found-session';
import { readFiles, type FoundFiles } from '@/imports/import';
import { findBlock, tickSailing } from '@/imports/selection';
import type { SavedSession } from '@/sessions/types';

import { copies, cruise, makeFit, pick, quatix, resetFiles, SPORTS } from './files-mock';

jest.mock(
  'expo-document-picker',
  () => jest.requireActual('@/imports/__tests__/files-mock').mockDocumentPicker,
);
jest.mock(
  'expo-file-system',
  () => jest.requireActual('@/imports/__tests__/files-mock').mockFileSystem,
);
jest.mock('expo-sqlite', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockSqlite);
jest.mock(
  'expo-sqlite/kv-store',
  () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore,
);
jest.mock(
  'expo-secure-store',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockSecureStore,
);
jest.mock(
  'expo-web-browser',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockWebBrowser,
);
jest.mock('expo-crypto', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockCrypto);
jest.mock(
  'expo-location',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation,
);
jest.mock(
  'expo-task-manager',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager,
);

const T0 = Date.UTC(2025, 6, 14, 12);
const HOUR = 3_600_000;

async function read(profileId = 'camille', isCancelled = () => false): Promise<FoundFiles> {
  const files = await pickFiles();

  return readFiles(files ?? [], profileId, () => {}, isCancelled);
}

async function readOne(...args: Parameters<typeof makeFit>): Promise<FoundFiles> {
  pick({ name: 'one.fit', bytes: makeFit(...args) });

  return read();
}

beforeEach(() => {
  resetFiles();
});

describe('a file', () => {
  // The same values as in `best-test.ts`: calculated apart from the app.
  it.each([
    ['dinghy-1', [9.69, 8.26, 7.81, 7.72]],
    ['dinghy-2', [10.25, 9.25, 8.92, 8.3]],
    ['offshore-1', [7.42, 7.16, 7.0, 6.92]],
    ['offshore-2', [8.95, 7.96, 7.67, 7.45]],
    ['offshore-3', [9.66, 9.25, 9.09, 8.9]],
    ['offshore-4', [10.17, 8.48, 7.97, 7.71]],
    ['offshore-5', [8.88, 8.49, 8.19, 7.94]],
    ['sportsboat-1', [9.82, 7.84, 7.35, 6.59]],
    ['sportsboat-2', [10.24, 8.08, 7.73, 6.87]],
  ])('of the quatix 5 gives its best speeds: %s', async (name, expected) => {
    pick(quatix(name));
    const { sessions, refused } = await read();

    expect(refused).toEqual([]);
    expect(BEST_DISTANCES_M.map((distance) => sessions[0].bests[distance])).toEqual(
      expected.map((kn) => expect.closeTo(kn, 1)),
    );
  });

  it('gives its dates, its sport and its distance', async () => {
    const { sessions } = await readOne(cruise(T0));

    expect(sessions).toEqual([
      expect.objectContaining({
        startedAt: T0,
        endedAt: T0 + 59_000,
        sport: 'sailing',
        distance: 12_345,
      }),
    ]);
  });

  it('only gives the time, the position, the speed and the accuracy of its points', async () => {
    const { sessions } = await readOne(cruise(T0, 2));

    expect(sessions[0].track).toEqual([
      {
        timestamp: T0,
        latitude: expect.closeTo(49.86, 6),
        longitude: expect.closeTo(4.6, 6),
        speed: 5,
        accuracy: 3,
      },
      expect.objectContaining({ timestamp: T0 + 1000 }),
    ]);
    expect(JSON.stringify(sessions)).not.toMatch(/heart/);
  });

  it('can lack the accuracy, the sport and the distance, and have the enhanced speed only', async () => {
    const { sessions } = await readOne(cruise(T0), {
      accuracy: null,
      sport: null,
      isEnhanced: true,
    });

    expect(sessions[0]).toMatchObject({ sport: null, distance: null });
    expect(sessions[0].track[0]).toMatchObject({ speed: 5, accuracy: null });
  });

  it.each([
    ['without position', { hasPosition: false }],
    ['without speed', { hasSpeed: false }],
    ['of a planned route', { type: 6 }],
  ])('%s has no session', async (_, options) => {
    expect(await readOne(cruise(T0), options)).toEqual({
      sessions: [],
      refused: [{ name: 'one.fit', reason: 'noTrack' }],
    });
  });

  it('that is too long is refused', async () => {
    const recording = (count: number): Recording => ({
      points: cruise(T0, count).map((point) => ({
        ...point,
        latitude: 49.86,
        longitude: 4.6,
        accuracy: null,
      })),
      sport: null,
      distance: null,
      serialNumber: null,
      createdAt: null,
    });

    // Not a file: the encoder of the tests takes seconds for so many points.
    expect(await toFoundSession(recording(MAX_POINTS), 'camille')).toMatchObject({ startedAt: T0 });
    expect(await toFoundSession(recording(MAX_POINTS + 1), 'camille')).toBe('tooLarge');
  });

  it('that cannot be read does not block the others', async () => {
    pick(
      { name: 'photo.jpg', bytes: strToU8('this is not a FIT file at all') },
      { name: 'empty.fit', bytes: new Uint8Array() },
      { name: 'cut.fit', bytes: makeFit(cruise(T0)).slice(0, 400) },
      { name: 'broken.zip', bytes: Uint8Array.from([0x50, 0x4b, 3, 4, 1, 2, 3]) },
      { name: 'good.fit', bytes: makeFit(cruise(T0)) },
    );
    const { sessions, refused } = await read();

    expect(sessions).toHaveLength(1);
    expect(refused).toEqual(
      ['photo.jpg', 'empty.fit', 'cut.fit', 'broken.zip'].map((name) => ({
        name,
        reason: 'unreadable',
      })),
    );
  });
});

describe('several files', () => {
  it('can be FIT files and archives of Garmin, the newest session first', async () => {
    const archive = zipSync({
      '123_ACTIVITY.fit': makeFit(cruise(T0 + 2 * HOUR)),
      'folder/456_ACTIVITY.FIT': makeFit(cruise(T0 + HOUR)),
      '__MACOSX/._123_ACTIVITY.fit': strToU8('hidden'),
      'readme.txt': strToU8('hello'),
    });
    pick(
      { name: 'one.fit', bytes: makeFit(cruise(T0)) },
      { name: 'garmin.zip', bytes: archive },
      { name: 'other.zip', bytes: zipSync({ 'readme.txt': strToU8('hello') }) },
    );
    const { sessions, refused } = await read();

    expect(sessions.map(({ startedAt }) => (startedAt - T0) / HOUR)).toEqual([2, 1, 0]);
    expect(refused).toEqual([{ name: 'other.zip', reason: 'noTrack' }]);
  });

  it('leave no temporary copy, even unreadable or after a cancellation', async () => {
    copies.set('file:///cache/DocumentPicker/left-by-a-killed-app', new Uint8Array(1));
    pick(quatix('dinghy-1'), { name: 'bad.fit', bytes: strToU8('bad') });
    await read();
    expect(copies.size).toBe(0);

    const { sessions } = await read('camille', () => true);
    expect(sessions).toEqual([]);
    expect(copies.size).toBe(0);
  });
});

describe('the identity of a session', () => {
  const idOf = async (profileId: string, options?: Parameters<typeof makeFit>[1]) => {
    pick({ name: `${Math.random()}.fit`, bytes: makeFit(cruise(T0), options) });

    return (await read(profileId)).sessions[0].id;
  };

  it('is the same for the same file, and lists it once', async () => {
    const id = await idOf('camille');
    // Written down: another value would import again every file already imported.
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(await idOf('camille')).toBe(id);

    pick(quatix('dinghy-1'), { ...quatix('dinghy-1'), name: 'copy.fit' });
    expect((await read()).sessions).toHaveLength(1);
  });

  it('is another one for another sailor, another watch or another time', async () => {
    const ids = [
      await idOf('camille'),
      await idOf('dominique'),
      await idOf('camille', { serialNumber: 42 }),
      await idOf('camille', { createdAt: T0 - 1000 }),
      await idOf('camille', { serialNumber: null }),
    ];

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses the first point when the file has no date', async () => {
    expect(await idOf('camille', { createdAt: null })).toBe(await idOf('camille'));
  });
});

describe('the selection', () => {
  const period = (id: string, start: number, end: number) => ({
    id,
    startedAt: T0 + start * HOUR,
    endedAt: T0 + end * HOUR,
  });
  const saved = (id: string, start: number, end: number): SavedSession => ({
    ...period(id, start, end),
    profileId: 'camille',
    boatType: 'windsurf',
    bests: { 100: null, 500: null, 1000: null, 1852: null },
    isUploaded: false,
    isRanked: true,
    source: 'phone',
    device: null,
  });

  it('refuses what is already on the phone, and what is at the same time', () => {
    const phone = [saved('a', 0, 2)];

    expect(findBlock(period('a', 0, 2), phone)).toBe('imported');
    expect(findBlock(period('b', 1, 3), phone)).toBe('overlapsSaved');
    expect(findBlock(period('b', 0.5, 1), phone)).toBe('overlapsSaved');
    expect(findBlock(period('b', 2, 3), phone)).toBeNull();
    expect(findBlock(period('b', 2, 4), phone, [period('b', 2, 4)])).toBeNull();
    expect(findBlock(period('b', 2, 4), phone, [period('c', 3, 5)])).toBe('overlapsTicked');
  });

  it('starts with the sailing sessions', async () => {
    const at = (hour: number, sport: number | null) => ({
      name: `${hour}.fit`,
      bytes: makeFit(cruise(T0 + hour * HOUR), { sport }),
    });
    pick(
      at(0, SPORTS.sailing),
      at(1, SPORTS.windsurfing),
      at(2, SPORTS.generic),
      at(3, null),
      at(4, SPORTS.running),
      at(5, SPORTS.sailing),
      // The same session, by a second watch.
      { name: 'other.fit', bytes: makeFit(cruise(T0), { serialNumber: 42 }) },
    );
    const { sessions } = await read();
    const ticked = tickSailing(sessions, [saved('phone', 4.9, 5.1)]);

    expect(
      sessions.filter(({ id }) => ticked.has(id)).map(({ startedAt }) => (startedAt - T0) / HOUR),
    ).toEqual([3, 2, 1, 0]);
  });
});
