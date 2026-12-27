import {
  mockCrypto,
  mockSecureStore,
  mockWebBrowser,
  rememberLogin,
  resetServers,
  servers,
} from '@/auth/__tests__/coupee-mock';
import type * as Auth from '@/auth/session';
import { garmin, mockGarmin } from '@/garmin/__tests__/garmin-mock';
import type * as Sync from '@/garmin/sync';
import type * as Device from '@/push/device';
import type * as Notifications from '@/push/notifications';
import { mockNetwork, resetNetwork } from '@/sessions/__tests__/network-mock';
import { mockKeyValueStore, mockSqlite, resetSqlite } from '@/sessions/__tests__/sqlite-mock';
import { mockLocation, mockTaskManager, resetLocationMock } from '@/speed/__tests__/location-mock';
import type * as Speed from '@/speed/session';

import { mockNotifications, mockPush, push, receiveNotification } from './notifications-mock';

// Not `jest.requireActual` in the factories: each launch would get another phone.
jest.mock('expo-notifications', () => mockNotifications);
// Expo Router replaces `fetch` when it loads, and nothing here needs it.
jest.mock('expo-router', () => ({}));
jest.mock('expo-secure-store', () => mockSecureStore);
jest.mock('expo-web-browser', () => mockWebBrowser);
jest.mock('expo-crypto', () => mockCrypto);
jest.mock('expo-network', () => mockNetwork);
jest.mock('expo-location', () => mockLocation);
jest.mock('expo-task-manager', () => mockTaskManager);
jest.mock('expo-sqlite', () => mockSqlite);
jest.mock('expo-sqlite/kv-store', () => mockKeyValueStore);

let auth: typeof Auth;
let sync: typeof Sync;
let device: typeof Device;
let notifications: typeof Notifications;
let speed: typeof Speed;
let stop = () => {};

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const tokens = () => [...push.devices.values()];

/** A launch of the app: the memory is empty, the store of the phone stays. */
async function launch(): Promise<void> {
  stop();
  jest.isolateModules(() => {
    auth = jest.requireActual('@/auth/session');
    sync = jest.requireActual('@/garmin/sync');
    device = jest.requireActual('@/push/device');
    notifications = jest.requireActual('@/push/notifications');
    speed = jest.requireActual('@/speed/session');
    // The platform of `mockPush()` is only in the modules of the test.
    jest.replaceProperty(jest.requireActual('react-native').Platform, 'OS', 'android');
  });
  stop = notifications.startPush();
  await auth.restoreAuth();
  await sync.syncGarmin();
  await settle();
}

beforeEach(async () => {
  resetNetwork();
  resetLocationMock();
  resetSqlite();
  resetServers();
  mockGarmin();
  mockPush();
  rememberLogin('Camille');
  await launch();
});

afterEach(async () => {
  await speed.stopSession();
  stop();
  stop = () => {};
  jest.useRealTimers();
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

describe('the choice', () => {
  it('is off at first, without a question nor a token', () => {
    expect(device.isPushOn()).toBe(false);
    expect(push.calls).toEqual(['no handler']);
    expect(push.requests).toEqual([]);
    expect(push.token).toBeNull();
  });

  it('gives the token to the API, once Android has the channel and the permission', async () => {
    await expect(device.turnPushOn()).resolves.toBe(true);

    expect(push.calls).toEqual([
      'no handler',
      'channel garmin-activities: Activités Garmin',
      'ask',
    ]);
    expect(tokens()).toEqual(['ExponentPushToken[1]']);
    expect(device.isPushOn()).toBe(true);
  });

  it('stays off after a refusal, without a token', async () => {
    push.willGrant = false;

    await expect(device.turnPushOn()).resolves.toBe(false);

    expect(device.isPushOn()).toBe(false);
    expect(push.token).toBeNull();
    expect(push.requests).toEqual([]);
  });

  it.each([
    ['Expo cannot be reached', () => (push.isExpoAvailable = false)],
    ['the API refuses', () => (push.answers = [500])],
    ['the answer of the API is lost', () => (push.answers = [null])],
  ])('stays off when %s', async (_, fail) => {
    fail();

    await expect(device.turnPushOn()).rejects.toThrow();
    await settle();

    expect(device.isPushOn()).toBe(false);
    expect(tokens()).toEqual([]);
  });

  it('ends at the API and at Google', async () => {
    await device.turnPushOn();

    await device.turnPushOff();
    await settle();

    expect(device.isPushOn()).toBe(false);
    expect(tokens()).toEqual([]);
    expect(push.token).toBeNull();
    // Otherwise Expo would get the next token.
    expect(push.isAutoRegistered).toBe(false);
  });

  it('stays on when the API cannot end it', async () => {
    await device.turnPushOn();
    push.answers = [500];

    await expect(device.turnPushOff()).rejects.toThrow();

    expect(device.isPushOn()).toBe(true);
  });

  it('gets another id and another token when it comes back', async () => {
    await device.turnPushOn();
    const [id] = push.devices.keys();
    await device.turnPushOff();
    await device.turnPushOn();

    expect(push.devices.has(id)).toBe(false);
    expect(tokens()).toEqual(['ExponentPushToken[2]']);
  });

  it('is not offered when it is on, nor when Android would not ask', async () => {
    await expect(device.canOfferPush()).resolves.toBe(true);
    push.canAskAgain = false;
    await expect(device.canOfferPush()).resolves.toBe(false);
    push.canAskAgain = true;
    await device.turnPushOn();
    await expect(device.canOfferPush()).resolves.toBe(false);
  });
});

describe('the next launch', () => {
  it('sends the token again, once', async () => {
    await device.turnPushOn();
    push.token = 'ExponentPushToken[changed]';
    push.requests = [];

    await launch();
    expect(device.isPushOn()).toBe(true);
    expect(tokens()).toEqual(['ExponentPushToken[changed]']);

    await sync.syncGarmin();
    await settle();
    expect(push.requests).toHaveLength(1);
  });

  it('tries again at the next reading of Garmin after a failure', async () => {
    await device.turnPushOn();
    push.devices.clear();
    push.answers = [500];
    await launch();
    expect(tokens()).toEqual([]);
    expect(device.isPushOn()).toBe(true);

    await sync.syncGarmin();
    await settle();
    expect(tokens()).toHaveLength(1);
  });

  it('ends the choice when the permission was taken back', async () => {
    await device.turnPushOn();
    push.granted = false;

    await launch();

    expect(device.isPushOn()).toBe(false);
    expect(tokens()).toEqual([]);
  });

  it('ends the choice when Garmin was disconnected elsewhere', async () => {
    await device.turnPushOn();
    garmin.connected = false;
    push.requests = [];

    await launch();

    expect(device.isPushOn()).toBe(false);
    // The API has already forgotten the phone.
    expect(push.requests).toEqual([]);
    expect(push.token).toBeNull();
  });

  it('keeps the choice when Garmin cannot be read', async () => {
    await device.turnPushOn();
    garmin.failures.set('GET connection', 500);

    await launch();

    expect(device.isPushOn()).toBe(true);
  });
});

describe('the logout', () => {
  it('tells the API before the end of the login', async () => {
    await device.turnPushOn();
    push.requests = [];

    await auth.logOut();
    await settle();

    expect(push.requests).toEqual([expect.stringMatching(/^DELETE access-/)]);
    expect(tokens()).toEqual([]);
    expect(push.token).toBeNull();
    expect(device.isPushOn()).toBe(false);
  });

  it('ends the token at Google when the API cannot be told', async () => {
    await device.turnPushOn();
    push.answers = [500];

    await auth.logOut();
    await settle();

    expect(auth.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
    expect(push.token).toBeNull();
    expect(push.isAutoRegistered).toBe(false);
  });

  it('ends the token at the next launch when there was no network at all', async () => {
    await device.turnPushOn();
    push.answers = [500];
    push.isGoogleAvailable = false;
    await auth.logOut();
    await settle();
    expect(push.token).not.toBeNull();

    push.isGoogleAvailable = true;
    await launch();
    expect(push.token).toBeNull();

    // Only once: it must not end the token of a new choice.
    push.token = 'ExponentPushToken[new]';
    await launch();
    expect(push.token).toBe('ExponentPushToken[new]');
  });

  it('keeps a choice made again before the end of the former token', async () => {
    await device.turnPushOn();
    push.isGoogleAvailable = false;
    await device.turnPushOff();
    await device.turnPushOn();
    push.isGoogleAvailable = true;

    await launch();

    expect(push.token).not.toBeNull();
    expect(device.isPushOn()).toBe(true);
  });

  it('does not wait for an API that never answers', async () => {
    await device.turnPushOn();
    const answer = jest.mocked(fetch).getMockImplementation()!;
    jest
      .mocked(fetch)
      .mockImplementation((input, init) =>
        String(input).includes('push_devices') ? new Promise(() => {}) : answer(input, init),
      );
    jest.useFakeTimers();

    const logout = auth.logOut();
    await jest.advanceTimersByTimeAsync(5000);
    await logout;

    expect(auth.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
  });

  it('asks nothing of the API when the choice is off', async () => {
    await auth.logOut();

    expect(push.requests).toEqual([]);
  });

  it('also ends the token when Coupée ends the login', async () => {
    await device.turnPushOn();
    servers.sessions.clear();

    await launch();

    expect(auth.getAuthSnapshot()).toEqual({ status: 'loggedOut' });
    expect(push.token).toBeNull();
    expect(device.isPushOn()).toBe(false);
  });

  it('happens while the token is being sent', async () => {
    const turnOn = device.turnPushOn();
    await auth.logOut();
    await turnOn.catch(() => {});

    expect(device.isPushOn()).toBe(false);
  });
});

describe('a notification on the screen', () => {
  it('reads Garmin again, except during a measurement', async () => {
    garmin.requests = [];
    receiveNotification();
    await settle();
    expect(garmin.requests).toEqual(['GET connection', 'GET activities']);

    await speed.startSession({ boatType: 'windfoil', profileId: '019b' });
    receiveNotification();
    await settle();
    expect(garmin.requests).toHaveLength(2);
  });
});
