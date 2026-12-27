/**
 * Fakes of `expo-notifications` and of the phones that the API knows (ADR 0033). Usage:
 *
 *   jest.mock('expo-notifications', () => jest.requireActual('@/push/__tests__/notifications-mock').mockNotifications);
 *
 * Call `mockPush()` after `resetServers()`: it answers before the servers of `coupee-mock`. The phone is then an Android.
 */
import type { NotificationResponse } from 'expo-notifications';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/** The state of the phone, of Expo and of the API. A test changes it, `mockPush` restores it. */
export const push = {
  granted: false,
  canAskAgain: true,
  /** The answer of the sailor to Android. */
  willGrant: true,
  isExpoAvailable: true,
  isGoogleAvailable: true,
  /** The token of the phone, null once it has ended. */
  token: null as string | null,
  issued: 0,
  /** True: Expo gets the next token of the phone, as after `getExpoPushTokenAsync`. */
  isAutoRegistered: false,
  /** The calls of `expo-notifications`, in order. */
  calls: [] as string[],
  /** The tokens that the API has, by id of the phone. */
  devices: new Map<string, string>(),
  /** Replaces the next answers of the API, in order. Null: the answer is lost, after the change. */
  answers: [] as (number | null)[],
  /** `METHOD token of the sailor` for each request to the API. */
  requests: [] as string[],
};

let response: NotificationResponse | null = null;
const received = new Set<() => void>();
const responseListeners = new Set<() => void>();

function permission() {
  return { granted: push.granted, canAskAgain: push.canAskAgain };
}

function setResponse(next: NotificationResponse | null): void {
  response = next;
  responseListeners.forEach((listener) => listener());
}

export const mockNotifications = {
  AndroidImportance: { DEFAULT: 5 },
  setNotificationHandler: (handler: unknown) =>
    void push.calls.push(handler === null ? 'no handler' : 'handler'),
  setNotificationChannelAsync: async (id: string, { name }: { name: string }) =>
    void push.calls.push(`channel ${id}: ${name}`),
  getPermissionsAsync: async () => permission(),
  requestPermissionsAsync: async () => {
    push.calls.push('ask');
    push.granted ||= push.canAskAgain && push.willGrant;

    return permission();
  },
  getExpoPushTokenAsync: async () => {
    if (!push.isExpoAvailable) {
      throw new Error('Network request failed');
    }
    push.isAutoRegistered = true;
    push.token ??= `ExponentPushToken[${(push.issued += 1)}]`;

    return { type: 'expo', data: push.token };
  },
  setAutoServerRegistrationEnabledAsync: async (isEnabled: boolean) => {
    push.isAutoRegistered = isEnabled;
  },
  unregisterForNotificationsAsync: async () => {
    if (!push.isGoogleAvailable) {
      throw new Error('SERVICE_NOT_AVAILABLE');
    }
    push.token = null;
  },
  addNotificationReceivedListener: (listener: () => void) => {
    received.add(listener);
    return { remove: () => void received.delete(listener) };
  },
  clearLastNotificationResponseAsync: async () => setResponse(null),
  useLastNotificationResponse: () =>
    useSyncExternalStore(
      (listener) => {
        responseListeners.add(listener);
        return () => void responseListeners.delete(listener);
      },
      () => response,
    ),
};

/** A notification arrives while the app is on the screen. */
export function receiveNotification(): void {
  received.forEach((listener) => listener());
}

/** The sailor taps on a notification. */
export function tapNotification(): void {
  setResponse({ actionIdentifier: 'default' } as NotificationResponse);
}

export function lastTap(): NotificationResponse | null {
  return response;
}

const PATH = '/api/push_devices/';

export function mockPush(): void {
  jest.replaceProperty(Platform, 'OS', 'android');
  response = null;
  received.clear();
  Object.assign(push, {
    granted: false,
    canAskAgain: true,
    willGrant: true,
    isExpoAvailable: true,
    isGoogleAvailable: true,
    token: null,
    issued: 0,
    isAutoRegistered: false,
    calls: [],
    devices: new Map(),
    answers: [],
    requests: [],
  });
  const spy = jest.spyOn(globalThis, 'fetch');
  const others = spy.getMockImplementation() ?? globalThis.fetch;
  spy.mockImplementation(async (input, init) => {
    const url = String(input);
    const start = url.indexOf(PATH);
    if (start === -1) {
      return others(input, init);
    }
    const id = url.slice(start + PATH.length);
    const authorization = new Headers(init?.headers).get('Authorization') ?? 'anonymous';
    push.requests.push(`${init?.method} ${authorization.replace('Bearer ', '')}`);
    const answer = push.answers.shift();
    if (typeof answer === 'number') {
      return new Response('{}', { status: answer });
    }
    let status = 204;
    if (init?.method === 'PUT') {
      push.devices.set(id, JSON.parse(String(init.body)).token);
    } else if (!push.devices.delete(id)) {
      status = 404;
    }
    if (answer === null) {
      throw new TypeError('Network request failed');
    }

    return new Response(status === 204 ? null : '{}', { status });
  });
}
