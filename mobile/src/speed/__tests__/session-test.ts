import { PermissionsAndroid, Platform } from 'react-native';

import { MS_TO_KN } from '@/constants/speed-filter';
import { noBestSpeeds } from '@/speed/best';
import {
  flushPromises,
  location,
  mockLocation,
  resetLocationMock,
  taskExecutor,
} from '@/speed/__tests__/location-mock';

jest.mock(
  'expo-location',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation,
);
jest.mock(
  'expo-task-manager',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager,
);

type Session = typeof import('@/speed/session');

let session: Session;

async function runTask(locations: ReturnType<typeof location>[]): Promise<void> {
  await taskExecutor()({
    data: { locations },
    error: null,
    executionInfo: { eventId: '1', taskName: 'sillage-speed-tracking' },
  });
}

beforeAll(async () => {
  // Updates left registered by a killed app, restored by the task manager at launch.
  // The module is required after this setup, not imported: it stops such updates when it loads.
  resetLocationMock({ started: true });
  session = jest.requireActual<Session>('@/speed/session');
  await flushPromises();
});

afterEach(async () => {
  await session.stopSession();
});

describe('speed session', () => {
  it('stops updates left over from a killed app when it loads', () => {
    expect(mockLocation.stopLocationUpdatesAsync).toHaveBeenCalledWith(session.SPEED_TASK);
    expect(session.getSessionSnapshot().status).toBe('idle');
  });

  it('starts location updates with the "while in use" permission only', async () => {
    resetLocationMock();

    await session.startSession();

    expect(mockLocation.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockLocation.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
    expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalledWith('sillage-speed-tracking', {
      accuracy: 6,
      timeInterval: 1000,
      distanceInterval: 0,
      activityType: 4,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Sillage',
        notificationBody: 'Mesure de vitesse en cours',
        killServiceOnDestroy: true,
      },
    });
    expect(session.getSessionSnapshot()).toEqual({
      status: 'tracking',
      speedKn: null,
      lastKeptAt: null,
      startedAt: expect.any(Number),
      bests: noBestSpeeds,
    });
  });

  it('ignores a second start while starting', async () => {
    resetLocationMock();

    await Promise.all([session.startSession(), session.startSession()]);

    expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalledTimes(1);
  });

  it('does not start when the permission is denied', async () => {
    resetLocationMock({ granted: false });

    await session.startSession();

    expect(mockLocation.startLocationUpdatesAsync).not.toHaveBeenCalled();
    expect(session.getSessionSnapshot().status).toBe('denied');
  });

  it('reports an error when updates cannot start', async () => {
    resetLocationMock();
    mockLocation.startLocationUpdatesAsync.mockRejectedValueOnce(new Error('unavailable'));

    await session.startSession();

    expect(session.getSessionSnapshot().status).toBe('error');
  });

  it('publishes the filtered speed of the received locations', async () => {
    resetLocationMock();
    const listener = jest.fn();
    const unsubscribe = session.subscribeToSession(listener);
    await session.startSession();

    await runTask([location(3), location(null), location(9, 150)]);

    expect(session.getSessionSnapshot().speedKn).toBeCloseTo(3 * MS_TO_KN);
    expect(session.getSessionSnapshot().lastKeptAt).not.toBeNull();
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it('stops the updates and forgets the speed on stop', async () => {
    resetLocationMock();
    await session.startSession();
    await runTask([location(3)]);

    await session.stopSession();

    expect(mockLocation.stopLocationUpdatesAsync).toHaveBeenCalledWith('sillage-speed-tracking');
    expect(session.getSessionSnapshot()).toEqual({
      status: 'idle',
      speedKn: null,
      lastKeptAt: null,
      startedAt: null,
      bests: noBestSpeeds,
    });
  });

  describe('best speeds', () => {
    /** 100 m at 5 m/s with a peak of 7 m/s, that the median removes, and dropped fixes. */
    function run() {
      const start = Date.now();
      return Array.from({ length: 21 }, (_, second) => {
        const timestamp = start + second * 1000;
        return [
          location(second === 10 ? 7 : 5, 5, timestamp),
          location(60, 5, timestamp + 100),
          location(5, 150, timestamp + 200),
        ];
      }).flat();
    }
    const best100 = expect.closeTo((102 / 20) * MS_TO_KN);

    it('come from the kept fixes, without the median', async () => {
      resetLocationMock();
      await session.startSession();
      expect(session.getSessionSnapshot().bests).toEqual(noBestSpeeds);

      await runTask(run());

      expect(session.getSessionSnapshot().speedKn).toBeCloseTo(5 * MS_TO_KN);
      expect(session.getSessionSnapshot().bests).toEqual({ ...noBestSpeeds, 100: best100 });
    });

    it('stay after the stop, until the next start', async () => {
      resetLocationMock();
      await session.startSession();
      await runTask(run());

      await session.stopSession();
      expect(session.getSessionSnapshot().status).toBe('idle');
      expect(session.getSessionSnapshot().bests[100]).toEqual(best100);

      await session.startSession();
      expect(session.getSessionSnapshot().bests).toEqual(noBestSpeeds);
      await runTask([location(5)]);
      expect(session.getSessionSnapshot().bests).toEqual(noBestSpeeds);
    });

    it('stay when the updates fail to stop', async () => {
      resetLocationMock();
      await session.startSession();
      await runTask(run());
      mockLocation.stopLocationUpdatesAsync.mockRejectedValueOnce(new Error('unavailable'));

      await session.stopSession();

      expect(session.getSessionSnapshot().status).toBe('error');
      expect(session.getSessionSnapshot().bests[100]).toEqual(best100);
    });
  });

  it('stops updates received without a session', async () => {
    resetLocationMock({ started: true });

    await runTask([location(3)]);

    expect(mockLocation.stopLocationUpdatesAsync).toHaveBeenCalledWith('sillage-speed-tracking');
    expect(session.getSessionSnapshot().speedKn).toBeNull();
  });

  describe('notification permission', () => {
    let requestPermission: jest.SpiedFunction<typeof PermissionsAndroid.request>;

    function onAndroid(apiLevel: number): void {
      jest.replaceProperty(Platform, 'OS', 'android');
      jest.spyOn(Platform, 'Version', 'get').mockReturnValue(apiLevel);
    }

    beforeEach(() => {
      resetLocationMock();
      requestPermission = jest
        .spyOn(PermissionsAndroid, 'request')
        .mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('is requested on Android 13+, after the location permission and before the updates', async () => {
      onAndroid(33);

      await session.startSession();

      expect(requestPermission).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS');
      const [locationOrder] =
        mockLocation.requestForegroundPermissionsAsync.mock.invocationCallOrder;
      const [notificationOrder] = requestPermission.mock.invocationCallOrder;
      const [startOrder] = mockLocation.startLocationUpdatesAsync.mock.invocationCallOrder;
      expect(notificationOrder).toBeGreaterThan(locationOrder);
      expect(notificationOrder).toBeLessThan(startOrder);
    });

    it.each([
      ['refused', () => requestPermission.mockResolvedValue(PermissionsAndroid.RESULTS.DENIED)],
      ['failing', () => requestPermission.mockRejectedValue(new Error('no activity'))],
    ])('does not block the session when %s', async (_, setUp) => {
      onAndroid(34);
      setUp();

      await session.startSession();

      expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalled();
      expect(session.getSessionSnapshot().status).toBe('tracking');
    });

    it('is not requested before Android 13', async () => {
      onAndroid(32);

      await session.startSession();

      expect(requestPermission).not.toHaveBeenCalled();
      expect(session.getSessionSnapshot().status).toBe('tracking');
    });

    it('is not requested on iOS', async () => {
      await session.startSession();

      expect(requestPermission).not.toHaveBeenCalled();
    });

    it('is not requested when the location permission is denied', async () => {
      onAndroid(33);
      resetLocationMock({ granted: false });

      await session.startSession();

      expect(requestPermission).not.toHaveBeenCalled();
    });
  });
});
