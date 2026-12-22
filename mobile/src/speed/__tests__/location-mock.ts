/**
 * In-memory fakes of `expo-location` and `expo-task-manager` for tests. Usage:
 *
 *   jest.mock('expo-location', () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation);
 *   jest.mock('expo-task-manager', () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager);
 */
import type { LocationObject } from 'expo-location';
import type { TaskManagerTaskExecutor } from 'expo-task-manager';

let started = false;
let granted = true;

export const mockLocation = {
  Accuracy: { BestForNavigation: 6 },
  ActivityType: { OtherNavigation: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  requestBackgroundPermissionsAsync: jest.fn(),
  startLocationUpdatesAsync: jest.fn(),
  stopLocationUpdatesAsync: jest.fn(),
  hasStartedLocationUpdatesAsync: jest.fn(),
};

export const mockTaskManager = {
  defineTask: jest.fn(),
};

/** Resets the fakes: permission granted, no updates started. */
export function resetLocationMock(options: { started?: boolean; granted?: boolean } = {}): void {
  started = options.started ?? false;
  granted = options.granted ?? true;
  // Not `jest.clearAllMocks()`: the task is defined once, when the session module loads.
  Object.values(mockLocation).forEach((value) => {
    if (jest.isMockFunction(value)) {
      value.mockClear();
    }
  });
  mockLocation.requestForegroundPermissionsAsync.mockImplementation(async () => ({
    granted,
    status: granted ? 'granted' : 'denied',
    canAskAgain: true,
    expires: 'never',
  }));
  mockLocation.startLocationUpdatesAsync.mockImplementation(async () => {
    started = true;
  });
  mockLocation.stopLocationUpdatesAsync.mockImplementation(async () => {
    started = false;
  });
  mockLocation.hasStartedLocationUpdatesAsync.mockImplementation(async () => started);
}

/** The executor of the last task defined through `TaskManager.defineTask`. */
export function taskExecutor(): TaskManagerTaskExecutor<{ locations: LocationObject[] }> {
  const call = mockTaskManager.defineTask.mock.lastCall;
  if (call === undefined) {
    throw new Error('No task defined');
  }
  return call[1];
}

/** A location update, received now by default. */
export function location(
  speed: number | null,
  accuracy: number | null = 5,
  timestamp = Date.now(),
): LocationObject {
  return {
    timestamp,
    coords: {
      latitude: 49.77,
      longitude: 4.72,
      altitude: null,
      accuracy,
      altitudeAccuracy: null,
      heading: null,
      speed,
    },
  };
}

/** Lets pending promises settle. */
export function flushPromises(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}
