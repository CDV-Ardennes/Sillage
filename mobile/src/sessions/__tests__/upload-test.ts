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
import { mockNotifications } from '@/push/__tests__/notifications-mock';
import type * as Storage from '@/sessions/storage';
import type { NewSession, TrackPoint } from '@/sessions/types';
import type * as Upload from '@/sessions/upload';
import { mockLocation, mockTaskManager, resetLocationMock } from '@/speed/__tests__/location-mock';

import { countNetworkListeners, mockNetwork, resetNetwork, setOnline } from './network-mock';
import { failSqlite, mockKeyValueStore, mockSqlite, query, resetSqlite } from './sqlite-mock';

let mockUuid = 0;

// Not `jest.requireActual` in the factories: each launch would get another phone.
jest.mock('expo-notifications', () => mockNotifications);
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

/** `METHOD id` of each request about a session, in order. */
function sessionRequests(): string[] {
  return servers.requests.flatMap((sent) => {
    const [method, path] = sent.split(' ');
    return path?.startsWith('/api/speed_sessions/') ? [`${method} ${path.split('/').pop()}`] : [];
  });
}

function savedIds(): unknown[] {
  return query('SELECT id FROM speed_session ORDER BY started_at').map(({ id }) => id);
}

function waitingDeletions(): unknown[] {
  return query('SELECT id FROM deleted_session').map(({ id }) => id);
}

const FILE_ID = 'from-a-file';

function importFile(): void {
  storage.saveImportedSession(
    FILE_ID,
    {
      profileId: '019b',
      boatType: 'windsurf',
      startedAt: T0,
      endedAt: T0 + 60_000,
      bests: { 100: null, 500: null, 1000: null, 1852: null },
    },
    track,
  );
}

/** Holds the answers to the requests of this method, after the API has handled them. Returns the function that ends it. */
function holdAnswers(method: string): () => void {
  const answer = jest.mocked(fetch).getMockImplementation()!;
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  jest.mocked(fetch).mockImplementation(async (input, init) => {
    const response = await answer(input, init);
    if (init?.method === method) {
      await released;
    }
    return response;
  });

  return release;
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

describe('deletions', () => {
  it('are sent as soon as the session is deleted', async () => {
    await start();
    save();
    await settle();
    const [id] = savedIds();

    storage.deleteSession(String(id));
    await settle();

    expect(sessionRequests()).toEqual([`PUT ${id}`, `DELETE ${id}`]);
    expect(servers.speedSessions.size).toBe(0);
    expect(waitingDeletions()).toEqual([]);
  });

  it('wait for the network, even after a restart', async () => {
    await start();
    save();
    await settle();
    const [id] = savedIds();
    servers.isOnline = false;
    setOnline(false);
    storage.deleteSession(String(id));
    await settle();
    launch();
    await start();
    expect(savedIds()).toEqual([]);
    expect(waitingDeletions()).toEqual([id]);
    expect(servers.speedSessions.size).toBe(1);

    servers.isOnline = true;
    setOnline(true);
    await settle();
    expect(servers.speedSessions.size).toBe(0);
    expect(waitingDeletions()).toEqual([]);
  });

  it('of a session that was never sent do not hold the others', async () => {
    save();
    save({ startedAt: T0 + 100_000, endedAt: T0 + 200_000 });
    const [first, second] = savedIds();
    storage.deleteSession(String(first));
    await start();

    // The API answers 404 to the deletion.
    expect(sessionRequests()).toEqual([`DELETE ${first}`, `PUT ${second}`]);
    expect(waitingDeletions()).toEqual([]);
    expect(unsent()).toBe(0);
  });

  it('wait for the end of the sending of the session', async () => {
    await start();
    const release = holdAnswers('PUT');
    save();
    await settle();
    const [id] = savedIds();
    storage.deleteSession(String(id));
    await settle();
    expect(sessionRequests()).toEqual([`PUT ${id}`]);

    release();
    await settle();
    expect(sessionRequests()).toEqual([`PUT ${id}`, `DELETE ${id}`]);
    expect(servers.speedSessions.size).toBe(0);
  });

  it('are sent for a session that looks unsent, because its answer was lost', async () => {
    await start();
    servers.uploadAnswers = [null];
    save();
    await settle();
    expect([unsent(), servers.speedSessions.size]).toEqual([1, 1]);

    storage.deleteSession(String(savedIds()[0]));
    await settle();
    expect(servers.speedSessions.size).toBe(0);
    expect(waitingDeletions()).toEqual([]);
  });

  it('keep a session out of the sending in progress', async () => {
    save();
    save({ startedAt: T0 + 100_000, endedAt: T0 + 200_000 });
    const [first, second] = savedIds();
    const release = holdAnswers('PUT');
    await start();
    storage.deleteSession(String(second));
    release();
    await settle();

    expect(sessionRequests()).toEqual([`PUT ${first}`, `DELETE ${second}`]);
  });

  it('come before the new import of the same file, once there is network', async () => {
    await start();
    importFile();
    await settle();
    servers.isOnline = false;
    setOnline(false);
    storage.deleteSession(FILE_ID);
    importFile();
    await settle();
    expect(unsent()).toBe(1);

    servers.isOnline = true;
    setOnline(true);
    await settle();
    expect(sessionRequests()).toEqual([`PUT ${FILE_ID}`, `DELETE ${FILE_ID}`, `PUT ${FILE_ID}`]);
    expect([...servers.speedSessions.keys()]).toEqual([FILE_ID]);
    expect([unsent(), waitingDeletions()]).toEqual([0, []]);
  });

  it('do not lose a file imported again while its former session was being sent', async () => {
    await start();
    const release = holdAnswers('PUT');
    importFile();
    await settle();
    storage.deleteSession(FILE_ID);
    importFile();
    release();
    await settle();

    expect(sessionRequests()).toEqual([`PUT ${FILE_ID}`, `DELETE ${FILE_ID}`, `PUT ${FILE_ID}`]);
    expect([...servers.speedSessions.keys()]).toEqual([FILE_ID]);
    expect([unsent(), waitingDeletions()]).toEqual([0, []]);
  });

  it('let a refused session be sent again after a new import', async () => {
    servers.uploadAnswers = [{ status: 422, body: {} }];
    await start();
    importFile();
    await settle();
    storage.deleteSession(FILE_ID);
    await settle();
    importFile();
    await settle();

    expect(unsent()).toBe(0);
  });

  it('are tried again one minute later after an error, without holding the sessions', async () => {
    await start();
    save();
    await settle();
    const [id] = savedIds();
    // The session sent after the first one starts the sending again.
    servers.deletionAnswers = [{ status: 500 }, { status: 500 }];
    servers.isOnline = false;
    setOnline(false);
    storage.deleteSession(String(id));
    save({ startedAt: T0 + 100_000, endedAt: T0 + 200_000 });
    await settle();
    servers.isOnline = true;
    setOnline(true);
    await settle();
    expect(unsent()).toBe(0);
    expect(waitingDeletions()).toEqual([id]);

    jest.advanceTimersByTime(60_000);
    await settle();
    expect(waitingDeletions()).toEqual([]);
    expect([...servers.speedSessions.keys()]).toEqual(savedIds());
  });

  it('are sent again when their answer is lost', async () => {
    await start();
    save();
    await settle();
    servers.deletionAnswers = [null];
    storage.deleteSession(String(savedIds()[0]));
    await settle();
    expect(waitingDeletions()).toHaveLength(1);

    jest.advanceTimersByTime(60_000);
    await settle();
    expect(waitingDeletions()).toEqual([]);
  });

  it('give up a request without an answer after 30 seconds', async () => {
    await start();
    save();
    await settle();
    jest.mocked(fetch).mockImplementationOnce(
      (_, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    storage.deleteSession(String(savedIds()[0]));
    await settle();
    jest.advanceTimersByTime(30_000);
    await settle();
    expect(waitingDeletions()).toHaveLength(1);

    jest.advanceTimersByTime(60_000);
    await settle();
    expect(waitingDeletions()).toEqual([]);
  });

  it('wait for the next login of the same sailor', async () => {
    await start();
    save();
    await settle();
    const [id] = savedIds();
    servers.isOnline = false;
    setOnline(false);
    storage.deleteSession(String(id));
    await auth.logOut();
    await settle();
    servers.isOnline = true;
    setOnline(true);
    await settle();
    expect(waitingDeletions()).toEqual([id]);

    // Another sailor uses the phone.
    servers.apiAnswers = [
      { status: 200, body: { '@id': '/api/me', id: '019c', nickname: 'Dominique', club: null } },
    ];
    await auth.logIn();
    await settle();
    expect(auth.getAuthSnapshot()).toMatchObject({ profile: { id: '019c' } });
    expect(waitingDeletions()).toEqual([id]);
    await auth.logOut();

    await auth.logIn();
    await settle();
    expect(waitingDeletions()).toEqual([]);
    expect(sessionRequests()).toEqual([`PUT ${id}`, `DELETE ${id}`]);
  });

  it('stay when the sailor logs out before the answer', async () => {
    await start();
    save();
    await settle();
    const release = holdAnswers('DELETE');
    storage.deleteSession(String(savedIds()[0]));
    await settle();
    await auth.logOut();
    release();
    await settle();

    expect(waitingDeletions()).toHaveLength(1);
  });

  it('are forgotten with the account', async () => {
    await start();
    save();
    await settle();
    servers.deletionAnswers = [{ status: 500 }];
    storage.deleteSession(String(savedIds()[0]));
    await settle();
    expect(waitingDeletions()).toHaveLength(1);

    await auth.deleteAccount();
    expect(waitingDeletions()).toEqual([]);
  });
});
