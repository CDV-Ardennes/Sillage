import type { AppStateStatus } from 'react-native';

import {
  mockCrypto,
  mockSecureStore,
  mockWebBrowser,
  rememberLogin,
  resetServers,
  servers,
} from '@/auth/__tests__/coupee-mock';
import type * as Auth from '@/auth/session';
import type * as Storage from '@/sessions/storage';
import type { NewSession, TrackPoint } from '@/sessions/types';
import type * as Upload from '@/sessions/upload';
import { mockLocation, mockTaskManager, resetLocationMock } from '@/speed/__tests__/location-mock';

import { countNetworkListeners, mockNetwork, resetNetwork, setOnline } from './network-mock';
import { failSqlite, mockKeyValueStore, mockSqlite, query, resetSqlite } from './sqlite-mock';

let mockUuid = 0;

// Not `jest.requireActual` in the factories: each launch would get another phone.
jest.mock('expo-secure-store', () => mockSecureStore);
jest.mock('expo-web-browser', () => mockWebBrowser);
jest.mock('expo-crypto', () => ({
  ...mockCrypto,
  getRandomBytes: (size: number) => new Uint8Array(size).fill((mockUuid += 1)),
}));
jest.mock('expo-location', () => mockLocation);
jest.mock('expo-task-manager', () => mockTaskManager);
jest.mock('expo-sqlite', () => mockSqlite);
jest.mock('expo-sqlite/kv-store', () => mockKeyValueStore);
jest.mock('expo-network', () => mockNetwork);

const T0 = 1_766_300_000_000;
const track: TrackPoint[] = [
  { timestamp: T0 + 1000, latitude: 49.77000004, longitude: 4.72, speed: 5.25004, accuracy: 4.04 },
  { timestamp: T0 + 2000, latitude: 49.7701, longitude: 4.72019996, speed: 5.5, accuracy: 3.5 },
];

let auth: typeof Auth;
let storage: typeof Storage;
let upload: typeof Upload;
let stop: () => void = () => {};
let changeAppState: (state: AppStateStatus) => void;

/** A launch of the app: the memory is empty, the files of the phone stay. */
function launch(): void {
  stop();
  jest.isolateModules(() => {
    const { AppState } = jest.requireActual('react-native');
    jest.spyOn(AppState, 'addEventListener').mockImplementation((...args: unknown[]) => {
      changeAppState = args[1] as typeof changeAppState;
      return { remove: jest.fn() };
    });
    auth = jest.requireActual('@/auth/session');
    storage = jest.requireActual('@/sessions/storage');
    upload = jest.requireActual('@/sessions/upload');
  });
}

/** Lets the requests in progress end. */
async function settle(): Promise<void> {
  for (let turn = 0; turn < 50; turn += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

async function start(): Promise<void> {
  stop = upload.startUploads();
  await auth.restoreAuth();
  await settle();
}

function save(changes: Partial<NewSession> = {}): void {
  storage.saveSession(
    {
      profileId: '019b',
      boatType: 'wingfoil',
      startedAt: T0,
      endedAt: T0 + 60_000,
      bests: { 100: 12.34, 500: 10.5, 1000: null, 1852: null },
      ...changes,
    },
    track,
  );
}

function uploads(): string[] {
  return servers.requests.filter((sent) => sent.startsWith('PUT '));
}

function unsent(): number {
  return query('SELECT id FROM speed_session WHERE uploaded_at IS NULL').length;
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
  resetLocationMock();
  resetServers();
  resetSqlite();
  resetNetwork();
  rememberLogin('Camille');
  launch();
});

afterEach(() => {
  stop();
  stop = () => {};
  jest.useRealTimers();
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

describe('uploads', () => {
  it('sends a session as soon as it is saved', async () => {
    await start();
    save();
    await settle();

    const [{ id }] = query('SELECT id FROM speed_session');
    expect([...servers.speedSessions]).toEqual([
      [
        id,
        {
          boatType: 'wingfoil',
          source: 'phone',
          startedAt: '2025-12-21T06:53:20.000Z',
          endedAt: '2025-12-21T06:54:20.000Z',
          best100m: 12.34,
          best500m: 10.5,
          best1000m: null,
          best1nm: null,
          fixes: [
            { time: T0 + 1000, latitude: 49.77, longitude: 4.72, speed: 5.25, accuracy: 4 },
            { time: T0 + 2000, latitude: 49.7701, longitude: 4.7202, speed: 5.5, accuracy: 3.5 },
          ],
        },
      ],
    ]);
    expect(unsent()).toBe(0);
  });

  it('sends an import with its source, and takes the version that the API already has', async () => {
    servers.uploadAnswers = [{ status: 200, body: { boatType: 'windfoil', ranked: false } }];
    await start();
    const recorded = track.map((point) => ({ ...point, accuracy: null }));
    storage.saveImportedSession(
      'from-a-file',
      {
        profileId: '019b',
        boatType: 'windsurf',
        startedAt: T0,
        endedAt: T0 + 60_000,
        bests: { 100: null, 500: null, 1000: null, 1852: null },
      },
      recorded,
    );
    await settle();

    const [, init] =
      jest.mocked(fetch).mock.calls.find(([, options]) => options?.method === 'PUT') ?? [];
    expect(JSON.parse(String(init?.body))).toMatchObject({
      source: 'file',
      fixes: [{ accuracy: null }, { accuracy: null }],
    });
    expect(query('SELECT boat_type, ranked FROM speed_session')).toEqual([
      { boat_type: 'windfoil', ranked: 0 },
    ]);
    expect(unsent()).toBe(0);
  });

  it('sends the sessions left at launch, once', async () => {
    save();
    save({ startedAt: T0 + 100_000, endedAt: T0 + 200_000 });
    await start();
    expect(uploads()).toHaveLength(2);
    expect(unsent()).toBe(0);

    launch();
    await start();
    expect(uploads()).toHaveLength(2);
  });

  it('waits without network, and sends when it comes back', async () => {
    await start();
    servers.isOnline = false;
    setOnline(false);
    save();
    await settle();
    expect(unsent()).toBe(1);

    servers.isOnline = true;
    setOnline(true);
    await settle();
    expect(unsent()).toBe(0);
    expect(uploads()).toHaveLength(1);
  });

  it('does not try again for each change of the signal', async () => {
    await start();
    setOnline(true);
    servers.uploadAnswers = [{ status: 500 }];
    save();
    await settle();
    setOnline(true);
    await settle();

    expect(uploads()).toHaveLength(1);
  });

  it.each([
    ['an error of the API', { status: 503 }],
    ['a session being saved by another request', { status: 409 }],
    ['a lost answer', null],
  ])('tries again after %s, one minute later', async (_, answer) => {
    await start();
    servers.uploadAnswers = [answer];
    save();
    await settle();
    expect(unsent()).toBe(1);

    jest.advanceTimersByTime(60_000);
    await settle();
    expect(unsent()).toBe(0);
    expect(uploads()).toHaveLength(2);
    expect(servers.speedSessions.size).toBe(1);
  });

  it('tries again when the app comes back to the screen', async () => {
    await start();
    servers.uploadAnswers = [{ status: 503 }];
    save();
    await settle();

    changeAppState('background');
    await settle();
    expect(unsent()).toBe(1);
    changeAppState('active');
    await settle();
    expect(unsent()).toBe(0);
  });

  it('gives up a request without an answer', async () => {
    await start();
    jest.mocked(fetch).mockImplementationOnce(
      (_, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    save();
    await settle();
    expect(unsent()).toBe(1);

    jest.advanceTimersByTime(5 * 60_000);
    await settle();
    jest.advanceTimersByTime(60_000);
    await settle();
    expect(unsent()).toBe(0);
  });

  it('keeps a refused session until the next launch, and sends the others', async () => {
    servers.uploadAnswers = [{ status: 422, body: {} }];
    save();
    save({ startedAt: T0 + 100_000, endedAt: T0 + 200_000 });
    await start();
    expect(uploads()).toHaveLength(2);
    expect(unsent()).toBe(1);

    changeAppState('active');
    await settle();
    expect(uploads()).toHaveLength(2);

    launch();
    await start();
    expect(unsent()).toBe(0);
  });

  it('sends an end after the start when the clock went back', async () => {
    save({ endedAt: T0 - 5000 });
    await start();

    expect([...servers.speedSessions.values()][0]).toMatchObject({
      startedAt: '2025-12-21T06:53:20.000Z',
      endedAt: '2025-12-21T06:53:20.001Z',
    });
  });

  it('waits for the login, then gives the sessions without a sailor to the first one', async () => {
    save({ profileId: null });
    save({ profileId: 'dominique' });
    resetServers();
    await start();
    expect(uploads()).toEqual([]);

    servers.nickname = 'Camille';
    await auth.logIn();
    await settle();
    expect(uploads()).toHaveLength(1);
    expect(
      query('SELECT profile_id, uploaded_at IS NULL AS waits FROM speed_session ORDER BY waits'),
    ).toEqual([
      { profile_id: '019b', waits: 0 },
      { profile_id: 'dominique', waits: 1 },
    ]);
  });

  it('stops the request in progress at the logout', async () => {
    await start();
    let signal: AbortSignal | null | undefined;
    const answer = jest.mocked(fetch).getMockImplementation();
    jest.mocked(fetch).mockImplementation((input, init) => {
      if (init?.method !== 'PUT') {
        return answer!(input, init);
      }
      signal = init.signal;
      return new Promise((_, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('Aborted')));
      });
    });
    save();
    await settle();
    expect(signal?.aborted).toBe(false);

    await auth.logOut();
    await settle();
    expect(signal?.aborted).toBe(true);
    expect(unsent()).toBe(1);
  });

  it('survives a database that fails', async () => {
    await start();
    failSqlite('SET uploaded_at');
    save();
    await settle();
    expect(unsent()).toBe(1);

    failSqlite(null);
    jest.advanceTimersByTime(60_000);
    await settle();
    expect(unsent()).toBe(0);
    expect(servers.speedSessions.size).toBe(1);
  });

  it('stops listening', async () => {
    await start();
    stop();
    expect(countNetworkListeners()).toBe(0);

    save();
    await settle();
    expect(uploads()).toEqual([]);
  });
});
