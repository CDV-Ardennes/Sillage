import type * as Session from '@/auth/session';
import { mockNotifications } from '@/push/__tests__/notifications-mock';
import { mockKeyValueStore, mockSqlite, resetSqlite } from '@/sessions/__tests__/sqlite-mock';
import type * as Storage from '@/sessions/storage';
import type * as SpeedSession from '@/speed/session';
import {
  location,
  mockLocation,
  mockTaskManager,
  resetLocationMock,
  taskExecutor,
} from '@/speed/__tests__/location-mock';

import {
  mockCrypto,
  mockSecureStore,
  mockWebBrowser,
  rememberLogin,
  resetServers,
  servers,
  store,
} from './coupee-mock';

// Not `jest.requireActual` in the factories: each launch would get other fakes, with another store.
jest.mock('expo-notifications', () => mockNotifications);
jest.mock('expo-secure-store', () => mockSecureStore);
jest.mock('expo-web-browser', () => mockWebBrowser);
jest.mock('expo-crypto', () => mockCrypto);
jest.mock('expo-location', () => mockLocation);
jest.mock('expo-task-manager', () => mockTaskManager);
jest.mock('expo-sqlite', () => mockSqlite);
jest.mock('expo-sqlite/kv-store', () => mockKeyValueStore);

let session: typeof Session;
let speed: typeof SpeedSession;
let storage: typeof Storage;

/** A launch of the app: the memory is empty, the store of the phone stays. */
function launch(): void {
  jest.isolateModules(() => {
    session = jest.requireActual('@/auth/session');
    speed = jest.requireActual('@/speed/session');
    storage = jest.requireActual('@/sessions/storage');
  });
}

function apiRequests(): string[] {
  return servers.requests.filter((request) => request.includes('/api/'));
}

/** A measurement with one valid point. */
async function measure(profileId: string | null): Promise<void> {
  await speed.startSession({ boatType: 'windsurf', profileId });
  await taskExecutor()({
    data: { locations: [location(3)] },
    error: null,
    executionInfo: { eventId: '1', taskName: 'sillage-speed-tracking' },
  });
}

const camille = { status: 'loggedIn', profile: { id: '019b', nickname: 'Camille', club: null } };

beforeEach(() => {
  resetLocationMock();
  resetServers();
  resetSqlite();
  launch();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

describe('launch', () => {
  it('needs a login on a new phone', async () => {
    expect(session.getAuthSnapshot()).toEqual({ status: 'restoring' });
    await session.restoreAuth();

    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
    expect(servers.requests).toEqual([]);
  });

  it('has no login in a build without API', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    await session.restoreAuth();

    expect(session.getAuthSnapshot()).toEqual({ status: 'disabled' });
  });

  it('shows the last known profile at once, then the one of the API', async () => {
    rememberLogin('Camille');
    servers.nickname = 'Embruns';
    const seen: unknown[] = [];
    session.subscribeToAuth(() => seen.push(session.getAuthSnapshot()));
    await session.restoreAuth();

    expect(seen).toEqual([
      camille,
      { status: 'loggedIn', profile: { id: '019b', nickname: 'Embruns', club: null } },
    ]);
    expect(store.get('profile')).toContain('Embruns');
  });

  it('stays logged in without network', async () => {
    rememberLogin('Camille');
    servers.isOnline = false;
    await session.restoreAuth();

    expect(session.getAuthSnapshot()).toEqual(camille);
    expect(store.get('refresh-token')).toBe('refresh-0');
  });

  it.each([
    ['Coupée has an error', () => (servers.tokenAnswer = { status: 500, body: { error: 'x' } })],
    ['Coupée sends no token', () => (servers.tokenAnswer = { status: 200, body: {} })],
    ['the API has an error', () => (servers.apiAnswers = [{ status: 500 }])],
    [
      'the API refuses every token',
      () => (servers.apiAnswers = [{ status: 401 }, { status: 401 }]),
    ],
  ])('stays logged in when %s', async (_case, fail) => {
    rememberLogin('Camille');
    fail();
    await session.restoreAuth();

    expect(session.getAuthSnapshot()).toEqual(camille);
    expect(store.has('refresh-token')).toBe(true);
  });

  it('logs out when Coupée refuses the refresh token', async () => {
    rememberLogin('Camille');
    servers.sessions.clear();
    await session.restoreAuth();
    await Promise.resolve();

    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
    expect(store.size).toBe(0);
  });

  it('can try again when the profile was never loaded', async () => {
    rememberLogin(null);
    servers.isOnline = false;
    await session.restoreAuth();
    expect(session.getAuthSnapshot()).toEqual({ status: 'unavailable' });

    servers.isOnline = true;
    await session.retryAuth();
    expect(session.getAuthSnapshot()).toEqual({ status: 'needsNickname' });
  });

  it('can try again when the store of the phone fails', async () => {
    rememberLogin('Camille');
    mockSecureStore.getItemAsync.mockRejectedValueOnce(new Error('locked'));
    await session.restoreAuth();
    expect(session.getAuthSnapshot()).toEqual({ status: 'unavailable' });

    await session.retryAuth();
    expect(session.getAuthSnapshot()).toEqual(camille);
  });

  it('asks for a nickname when the profile was deleted on another phone', async () => {
    rememberLogin('Camille');
    servers.nickname = null;
    await session.restoreAuth();

    expect(session.getAuthSnapshot()).toEqual({ status: 'needsNickname' });
    expect(store.has('profile')).toBe(false);
  });
});

describe('login', () => {
  beforeEach(() => session.restoreAuth());

  it('asks for a nickname the first time, and creates the profile with it', async () => {
    await session.logIn();
    expect(session.getAuthSnapshot()).toEqual({ status: 'needsNickname' });
    expect(apiRequests()).toEqual(['GET /api/me access-1']);

    await session.chooseNickname('Camille');
    expect(session.getAuthSnapshot()).toEqual(camille);
    expect(apiRequests().at(-1)).toBe('POST /api/me access-1');
  });

  it('opens the app for a sailor who has a profile', async () => {
    servers.nickname = 'Camille';
    await session.logIn();

    expect(session.getAuthSnapshot()).toEqual(camille);
  });

  it('uses PKCE with the client and the redirect URI of Coupée', async () => {
    await session.logIn();

    expect(Object.fromEntries(servers.authorization ?? [])).toMatchObject({
      client_id: 'sillage-app',
      redirect_uri: 'fr.cdvardennes.sillage://auth',
      response_type: 'code',
      scope: 'openid profile offline_access',
      code_challenge_method: 'S256',
    });
    expect(servers.authorization?.has('prompt')).toBe(false);
  });

  it('keeps the refresh token on the phone, never the access token', async () => {
    await session.logIn();

    expect(store.get('refresh-token')).toBe('refresh-1');
    expect([...store.values()].join()).not.toContain('access-');
  });

  it('is still there after a restart', async () => {
    servers.nickname = 'Camille';
    await session.logIn();
    launch();
    await session.restoreAuth();

    expect(session.getAuthSnapshot()).toEqual(camille);
  });

  it('does nothing when the browser is closed', async () => {
    servers.isCancelled = true;
    await session.logIn();

    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
    expect(store.size).toBe(0);
  });

  it('fails without network, or with an answer for another login', async () => {
    mockWebBrowser.openAuthSessionAsync.mockResolvedValueOnce({
      type: 'success',
      url: 'fr.cdvardennes.sillage://auth?code=code&state=other',
    });
    await expect(session.logIn()).rejects.toThrow();

    servers.isOnline = false;
    await expect(session.logIn()).rejects.toThrow('Network request failed');
    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
  });

  it('loads the profile when it already exists', async () => {
    await session.logIn();
    servers.nickname = 'Camille';
    servers.apiAnswers = [{ status: 409, body: {} }];
    await session.chooseNickname('Embruns');

    expect(session.getAuthSnapshot()).toEqual(camille);
  });
});

describe('logout', () => {
  beforeEach(async () => {
    rememberLogin('Camille');
    await session.restoreAuth();
  });

  it('ends the session of Coupée and forgets everything', async () => {
    await session.logOut();

    expect(servers.requests.at(-1)).toBe('/logout');
    expect(servers.sessions.size).toBe(0);
    expect(store.size).toBe(0);
    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
  });

  it('works without network, and the next login asks for the credentials', async () => {
    servers.isOnline = false;
    await session.logOut();
    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
    expect([...store.keys()]).toEqual(['ask-credentials']);

    servers.isOnline = true;
    launch();
    await session.restoreAuth();
    await session.logIn();
    expect(servers.authorization?.get('prompt')).toBe('login');
    expect(store.has('ask-credentials')).toBe(false);
  });

  it('gives up when Coupée does not answer', async () => {
    jest.useFakeTimers();
    jest.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => {}));
    const done = session.logOut();
    await jest.advanceTimersByTimeAsync(10_000);
    await done;

    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
  });

  it('stops the measurement and saves it, without a result for the next sailor', async () => {
    await measure('019b');
    await session.logOut();

    expect(speed.getSessionSnapshot()).toMatchObject({ status: 'idle', result: null });
    expect(storage.getSavedSessions('019b')).toMatchObject({
      sessions: [{ boatType: 'windsurf' }],
    });
  });

  it('ignores an answer that comes after it', async () => {
    const renaming = session.changeNickname('Embruns');
    const leaving = session.logOut();
    await Promise.allSettled([renaming, leaving]);

    launch();
    await session.restoreAuth();
    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
  });
});

describe('profile', () => {
  beforeEach(async () => {
    rememberLogin('Camille');
    await session.restoreAuth();
  });

  // rememberLogin() stores a profile without a club, as the former versions of the app did.
  it('changes and leaves the club, and keeps it on the phone', async () => {
    await session.restoreAuth();
    expect(session.getAuthSnapshot()).toEqual(camille);

    await session.changeClub('019c');
    const club = { id: '019c', name: 'Club 019c' };
    expect(session.getAuthSnapshot()).toEqual({
      status: 'loggedIn',
      profile: { ...camille.profile, club },
    });
    expect(JSON.parse(store.get('profile') ?? '')).toMatchObject({ club });

    await session.changeNickname('Embruns');
    expect(session.getAuthSnapshot()).toMatchObject({ profile: { nickname: 'Embruns', club } });

    await session.quitClub();
    expect(session.getAuthSnapshot()).toMatchObject({ profile: { club: null } });
    expect(JSON.parse(store.get('profile') ?? '')).toMatchObject({ club: null });
  });

  it('keeps the club when the network fails', async () => {
    servers.club = '019c';
    await session.restoreAuth();

    servers.isOnline = false;
    await expect(session.quitClub()).rejects.toThrow();

    expect(session.getAuthSnapshot()).toMatchObject({ profile: { club: { id: '019c' } } });
  });

  it('changes the nickname', async () => {
    await session.changeNickname('Embruns');

    expect(session.getAuthSnapshot()).toEqual({
      status: 'loggedIn',
      profile: { id: '019b', nickname: 'Embruns', club: null },
    });
    expect(store.get('profile')).toContain('Embruns');
  });

  it('is deleted, then the sailor is logged out', async () => {
    await session.deleteAccount();

    expect(servers.nickname).toBeNull();
    expect(servers.requests.at(-1)).toBe('/logout');
    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
  });

  it('is deleted with the sessions of the sailor on this phone, and no others', async () => {
    await measure('019c');
    await speed.stopSession();
    await measure('019b');
    await speed.stopSession();
    await measure('019b');
    await session.deleteAccount();

    expect(storage.getSavedSessions('019b')).toEqual({ status: 'ready', sessions: [] });
    expect(storage.getSavedSessions('019c')).toMatchObject({ sessions: [{ profileId: '019c' }] });
  });

  it('stays when the deletion fails', async () => {
    servers.isOnline = false;
    await expect(session.deleteAccount()).rejects.toThrow();

    expect(session.getAuthSnapshot()).toEqual(camille);
  });
});

describe('on the water', () => {
  it('waits until the result is closed to ask for a login', async () => {
    rememberLogin('Camille');
    servers.isOnline = false;
    await session.restoreAuth();
    await speed.startSession({ boatType: 'windsurf', profileId: '019b' });

    servers.isOnline = true;
    servers.sessions.clear();
    await expect(session.changeNickname('Embruns')).rejects.toThrow('The login has expired');
    expect(session.getAuthSnapshot()).toEqual(camille);

    await speed.stopSession();
    await new Promise((resolve) => setImmediate(resolve));
    expect(session.getAuthSnapshot()).toEqual(camille);

    speed.dismissResult();
    await new Promise((resolve) => setImmediate(resolve));
    expect(session.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
  });
});
