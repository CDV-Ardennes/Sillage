import { PermissionsAndroid, Platform } from 'react-native';

import { MS_TO_KN } from '@/constants/speed-filter';
import { getLastBoatType, getSavedSessions } from '@/sessions/storage';
import { failSqlite, query } from '@/sessions/__tests__/sqlite-mock';
import { noBestSpeeds } from '@/speed/best';
import {
  flushPromises,
  location,
  mockLocation,
  resetLocationMock,
  taskExecutor,
} from '@/speed/__tests__/location-mock';

let mockRandom = 0;

jest.mock(
  'expo-location',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation,
);
jest.mock(
  'expo-task-manager',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager,
);

jest.mock('expo-crypto', () => ({
  getRandomBytes: (size: number) => new Uint8Array(size).fill((mockRandom += 1)),
}));
jest.mock('expo-sqlite', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockSqlite);
jest.mock(
  'expo-sqlite/kv-store',
  () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore,
);

type Session = typeof import('@/speed/session');

let session: Session;
const setup = { boatType: 'wingfoil', profileId: null } as const;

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
  session.dismissResult();
});

describe('speed session', () => {
  it('stops updates left over from a killed app when it loads', () => {
    expect(mockLocation.stopLocationUpdatesAsync).toHaveBeenCalledWith(session.SPEED_TASK);
    expect(session.getSessionSnapshot().status).toBe('idle');
  });

  it('starts location updates with the "while in use" permission only', async () => {
    resetLocationMock();

    await session.startSession(setup);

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
      result: null,
    });
  });

  it('ignores a second start while starting', async () => {
    resetLocationMock();

    await Promise.all([session.startSession(setup), session.startSession(setup)]);

    expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalledTimes(1);
  });

  it('does not start when the permission is denied', async () => {
    resetLocationMock({ granted: false });

    await session.startSession(setup);

    expect(mockLocation.startLocationUpdatesAsync).not.toHaveBeenCalled();
    expect(session.getSessionSnapshot().status).toBe('denied');
  });

  it('reports an error when updates cannot start', async () => {
    resetLocationMock();
    mockLocation.startLocationUpdatesAsync.mockRejectedValueOnce(new Error('unavailable'));

    await session.startSession(setup);

    expect(session.getSessionSnapshot().status).toBe('error');
  });

  it('publishes the filtered speed of the received locations', async () => {
    resetLocationMock();
    const listener = jest.fn();
    const unsubscribe = session.subscribeToSession(listener);
    await session.startSession(setup);

    await runTask([location(3), location(null), location(9, 150)]);

    expect(session.getSessionSnapshot().speedKn).toBeCloseTo(3 * MS_TO_KN);
    expect(session.getSessionSnapshot().lastKeptAt).not.toBeNull();
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it('stops the updates and forgets the speed on stop', async () => {
    resetLocationMock();
    await session.startSession(setup);
    await runTask([location(3)]);

    await session.stopSession();

    expect(mockLocation.stopLocationUpdatesAsync).toHaveBeenCalledWith('sillage-speed-tracking');
    expect(session.getSessionSnapshot()).toEqual({
      status: 'idle',
      speedKn: null,
      lastKeptAt: null,
      startedAt: null,
      bests: noBestSpeeds,
      result: expect.objectContaining({ outcome: 'saved' }),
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
      await session.startSession(setup);
      expect(session.getSessionSnapshot().bests).toEqual(noBestSpeeds);

      await runTask(run());

      expect(session.getSessionSnapshot().speedKn).toBeCloseTo(5 * MS_TO_KN);
      expect(session.getSessionSnapshot().bests).toEqual({ ...noBestSpeeds, 100: best100 });
    });

    it('go to the result at the stop, and start again from nothing', async () => {
      resetLocationMock();
      await session.startSession(setup);
      await runTask(run());

      await session.stopSession();
      expect(session.getSessionSnapshot().bests).toEqual(noBestSpeeds);
      expect(session.getSessionSnapshot().result?.bests).toEqual({ ...noBestSpeeds, 100: best100 });

      await session.startSession(setup);
      expect(session.getSessionSnapshot().result).toBeNull();
      await runTask([location(5)]);
      expect(session.getSessionSnapshot().bests).toEqual(noBestSpeeds);
    });
  });

  describe('stop', () => {
    const T0 = 1_766_300_000_000;

    function sessions() {
      const saved = getSavedSessions(null);
      return saved.status === 'ready' ? saved.sessions : [];
    }

    beforeEach(() => {
      resetLocationMock();
      jest.spyOn(Date, 'now').mockReturnValue(T0);
    });

    afterEach(() => {
      failSqlite(null);
      jest.restoreAllMocks();
    });

    it('saves the session with the kept fixes only, and shows its result', async () => {
      const before = sessions().length;
      await session.startSession({ boatType: 'dinghy_single', profileId: null });
      await runTask([
        location(3, 5, T0 + 0.4),
        location(null, 5, T0 + 500),
        location(3.5, 4, T0 + 1000.6),
        location(9, 150, T0 + 2000),
      ]);
      expect(sessions()).toHaveLength(before);
      jest.mocked(Date.now).mockReturnValue(T0 + 62_000);
      await session.stopSession();

      expect(session.getSessionSnapshot().result).toEqual({
        boatType: 'dinghy_single',
        durationMs: 62_000,
        bests: noBestSpeeds,
        outcome: 'saved',
      });
      expect(sessions()).toHaveLength(before + 1);
      const saved = sessions().find(({ startedAt }) => startedAt === T0);
      expect(saved).toMatchObject({
        boatType: 'dinghy_single',
        profileId: null,
        endedAt: T0 + 62_000,
        bests: noBestSpeeds,
      });
      const place = { session_id: saved?.id, latitude: 49.77, longitude: 4.72 };
      expect(query(`SELECT * FROM fix WHERE session_id = '${saved?.id}'`)).toEqual([
        { ...place, timestamp: T0, speed: 3, accuracy: 5 },
        { ...place, timestamp: T0 + 1001, speed: 3.5, accuracy: 4 },
      ]);
    });

    it('keeps the sailor of the start', async () => {
      await session.startSession({ boatType: 'other', profileId: 'camille' });
      await runTask([location(3, 5, T0)]);
      await session.stopSession();

      expect(getSavedSessions('camille')).toMatchObject({ sessions: [{ profileId: 'camille' }] });
    });

    it('does not save a session without a valid point', async () => {
      const before = sessions().length;
      await session.startSession(setup);
      await runTask([location(null, 5, T0), location(3, 150, T0 + 1000)]);
      await session.stopSession();

      expect(session.getSessionSnapshot().result?.outcome).toBe('empty');
      expect(sessions()).toHaveLength(before);
    });

    it('says when the phone cannot save the session', async () => {
      await session.startSession(setup);
      await runTask([location(3, 5, T0)]);
      failSqlite('INSERT INTO fix');
      await session.stopSession();

      expect(session.getSessionSnapshot().result?.outcome).toBe('failed');
    });

    it('saves the session when the updates fail to stop', async () => {
      await session.startSession(setup);
      await runTask([location(3, 5, T0)]);
      mockLocation.stopLocationUpdatesAsync.mockRejectedValueOnce(new Error('unavailable'));
      await session.stopSession();

      expect(session.getSessionSnapshot().status).toBe('idle');
      expect(session.getSessionSnapshot().result?.outcome).toBe('saved');
    });

    it('keeps the result until the sailor closes it', async () => {
      await session.startSession(setup);
      await session.stopSession();
      await session.stopSession();
      expect(session.getSessionSnapshot().result).not.toBeNull();

      session.dismissResult();
      expect(session.getSessionSnapshot().result).toBeNull();
    });

    it('cancels a session that is still starting', async () => {
      const starting = session.startSession(setup);
      await session.stopSession();
      await starting;

      expect(session.getSessionSnapshot()).toMatchObject({ status: 'idle', result: null });
      expect(await mockLocation.hasStartedLocationUpdatesAsync()).toBe(false);
    });
  });

  it('remembers the boat type of the start', async () => {
    resetLocationMock();
    await session.startSession({ boatType: 'sportsboat', profileId: null });

    expect(getLastBoatType()).toBe('sportsboat');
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

      await session.startSession(setup);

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

      await session.startSession(setup);

      expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalled();
      expect(session.getSessionSnapshot().status).toBe('tracking');
    });

    it('is not requested before Android 13', async () => {
      onAndroid(32);

      await session.startSession(setup);

      expect(requestPermission).not.toHaveBeenCalled();
      expect(session.getSessionSnapshot().status).toBe('tracking');
    });

    it('is not requested on iOS', async () => {
      await session.startSession(setup);

      expect(requestPermission).not.toHaveBeenCalled();
    });

    it('is not requested when the location permission is denied', async () => {
      onAndroid(33);
      resetLocationMock({ granted: false });

      await session.startSession(setup);

      expect(requestPermission).not.toHaveBeenCalled();
    });
  });
});
