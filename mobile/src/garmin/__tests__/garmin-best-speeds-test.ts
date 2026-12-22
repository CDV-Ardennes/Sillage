/**
 * An activity gives the best speeds of its FIT file, when Garmin sends the points of this file. Only a real activity can
 * tell that Garmin sends them all (ADR 0028).
 */
import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { fetchPoints } from '@/garmin/activities';
import { quatix } from '@/imports/__tests__/files-mock';
import { readFit } from '@/imports/fit';
import { measureTrack } from '@/imports/measure';

jest.mock(
  'expo-secure-store',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockSecureStore,
);
jest.mock(
  'expo-web-browser',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockWebBrowser,
);
jest.mock('expo-crypto', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockCrypto);

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

it.each(['dinghy-1', 'sportsboat-1', 'offshore-1'])('%s', async (name) => {
  const { points } = await readFit(quatix(name).bytes);
  const expected = measureTrack(points);
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
  // As the API gives them: whole seconds, and no accuracy.
  const fixes = points.map(({ timestamp, latitude, longitude, speed }) => ({
    time: Math.floor(timestamp / 1000) * 1000,
    latitude,
    longitude,
    speed,
    accuracy: null,
  }));
  jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify({ fixes })));

  const measured = measureTrack(await fetchPoints('019b'));

  if (typeof expected === 'string' || typeof measured === 'string') {
    throw new Error('The track cannot be measured');
  }
  expect(expected.bests[100]).not.toBeNull();
  for (const distance of BEST_DISTANCES_M) {
    expect(
      Math.abs((measured.bests[distance] ?? 0) - (expected.bests[distance] ?? 0)),
    ).toBeLessThan(0.1);
  }
});
