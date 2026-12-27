/** What the app does with the notifications of the new activities of Garmin (ADR 0033). */
import {
  addNotificationReceivedListener,
  clearLastNotificationResponseAsync,
  setNotificationHandler,
  useLastNotificationResponse,
} from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { getGarminSnapshot, subscribeToGarmin, syncGarmin } from '@/garmin/sync';
import { checkPush, finishEnding, isPushSupported } from '@/push/device';
import { isMeasuring } from '@/speed/session';

/** Follows the notifications and the connection to Garmin from now on. Returns the function that stops it. */
export function startPush(): () => void {
  if (!isPushSupported()) {
    return () => {};
  }
  finishEnding();
  // Android then shows nothing while the app is on the screen: the app reads Garmin again instead.
  setNotificationHandler(null);
  const received = addNotificationReceivedListener(() => void syncGarmin());
  const unsubscribe = subscribeToGarmin(() => {
    const { connection, status } = getGarminSnapshot();
    if (status === 'ready' && connection !== null) {
      void checkPush(connection.isConnected);
    }
  });

  return () => {
    received.remove();
    unsubscribe();
  };
}

/**
 * Opens the Sessions tab after a tap on a notification, also on the one that opened the app. Must be under `AuthGate`: the
 * tap waits for the login. There is only one kind of notification.
 */
export function useNotificationTap(): void {
  const response = useLastNotificationResponse();
  // The global `router` isn't ready yet when the tap has opened the app.
  const router = useRouter();

  useEffect(() => {
    if (!response) {
      return;
    }
    clearLastNotificationResponseAsync().catch(() => {});
    // Nothing replaces the speed screen on the water.
    if (!isMeasuring()) {
      router.navigate('/sessions');
      void syncGarmin();
    }
  }, [response, router]);
}
