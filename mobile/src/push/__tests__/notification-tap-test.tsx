import { act, screen } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useSyncExternalStore } from 'react';
import { Text } from 'react-native';

import { NotificationTap } from '@/components/notification-tap';
import { syncGarmin } from '@/garmin/sync';
import { isMeasuring } from '@/speed/session';

import { lastTap, tapNotification } from './notifications-mock';

jest.mock(
  'expo-notifications',
  () => jest.requireActual('@/push/__tests__/notifications-mock').mockNotifications,
);
jest.mock('@/garmin/sync', () => ({ syncGarmin: jest.fn(async () => {}) }));
jest.mock('@/push/device', () => ({}));
jest.mock('@/speed/session', () => ({ isMeasuring: jest.fn(() => false) }));

let isLoggedIn = true;
const listeners = new Set<() => void>();

function logIn(): void {
  isLoggedIn = true;
  listeners.forEach((listener) => listener());
}

/** As `AuthGate` in the layout of the app. */
function Layout() {
  const isOpen = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => isLoggedIn,
  );

  return isOpen ? (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <NotificationTap />
    </>
  ) : (
    <Text>{'login'}</Text>
  );
}

const routes = {
  _layout: Layout,
  index: () => <Text>{'speed'}</Text>,
  sessions: () => <Text>{'sessions'}</Text>,
  'clubs/index': () => <Text>{'clubs'}</Text>,
};

beforeEach(() => {
  isLoggedIn = true;
  jest.mocked(syncGarmin).mockClear();
  jest.mocked(isMeasuring).mockReturnValue(false);
});

describe('a tap on a notification', () => {
  it('opens the sessions and reads Garmin, each time', async () => {
    await renderRouter(routes, { initialUrl: '/clubs' });
    expect(screen.getByText('clubs')).toBeOnTheScreen();

    await act(async () => tapNotification());
    expect(screen.getByText('sessions')).toBeOnTheScreen();
    expect(syncGarmin).toHaveBeenCalledTimes(1);

    await act(async () => router.navigate('/'));
    await act(async () => tapNotification());
    expect(screen.getByText('sessions')).toBeOnTheScreen();
    expect(syncGarmin).toHaveBeenCalledTimes(2);
  });

  it('opens the sessions when it also opened the app', async () => {
    tapNotification();
    await renderRouter(routes, { initialUrl: '/' });

    expect(screen.getByText('sessions')).toBeOnTheScreen();
    expect(lastTap()).toBeNull();
  });

  it('waits for the login', async () => {
    isLoggedIn = false;
    tapNotification();
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText('login')).toBeOnTheScreen();

    await act(async () => logIn());

    expect(screen.getByText('sessions')).toBeOnTheScreen();
  });

  it('does not leave the speed screen during a measurement', async () => {
    jest.mocked(isMeasuring).mockReturnValue(true);
    await renderRouter(routes, { initialUrl: '/' });

    await act(async () => tapNotification());

    expect(screen.getByText('speed')).toBeOnTheScreen();
    expect(lastTap()).toBeNull();
  });
});
