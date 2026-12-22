import {
  rememberLogin,
  resetServers,
  servers,
  store,
  violation,
} from '@/auth/__tests__/coupee-mock';
import { deleteTokens, restoreTokens } from '@/auth/tokens';
import { ApiError, request } from '@/api/client';

jest.mock(
  'expo-secure-store',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockSecureStore,
);
jest.mock(
  'expo-web-browser',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockWebBrowser,
);
jest.mock('expo-crypto', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockCrypto);

beforeEach(async () => {
  resetServers();
  rememberLogin('Camille');
  await restoreTokens();
});

afterEach(async () => {
  await deleteTokens();
  jest.useRealTimers();
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

function refreshes(): number {
  return servers.requests.filter((sent) => sent === '/token').length;
}

describe('request', () => {
  it('sends the access token, and keeps it for the next requests', async () => {
    await request('GET', '/api/me');
    await request('GET', '/api/me');

    expect(servers.requests.slice(-2)).toEqual(['GET /api/me access-1', 'GET /api/me access-1']);
    expect(refreshes()).toBe(1);
    expect(store.get('refresh-token')).toBe('refresh-1');
  });

  it('refreshes the access token once for simultaneous requests', async () => {
    await Promise.all([request('GET', '/api/me'), request('GET', '/api/me')]);

    expect(refreshes()).toBe(1);
  });

  it('refreshes the access token before it expires', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
    await request('GET', '/api/me');
    jest.setSystemTime(Date.now() + 271_000);
    await request('GET', '/api/me');

    expect(servers.requests.at(-1)).toBe('GET /api/me access-2');
  });

  it('tries again once with another token after a 401', async () => {
    servers.apiAnswers = [{ status: 401 }];
    await expect(request('GET', '/api/me')).resolves.toHaveProperty('status', 200);
    expect(servers.requests.at(-1)).toBe('GET /api/me access-2');

    servers.apiAnswers = [{ status: 401 }, { status: 401 }];
    await expect(request('GET', '/api/me')).rejects.toHaveProperty('status', 401);
  });

  it('gives the messages of a refused nickname', async () => {
    servers.apiAnswers = [violation('Ce pseudo est déjà utilisé.')];
    const refused = request('PATCH', '/api/me', { body: { nickname: 'Yohan' } });

    await expect(refused).rejects.toBeInstanceOf(ApiError);
    await expect(refused).rejects.toHaveProperty('violations', ['Ce pseudo est déjà utilisé.']);
  });

  it('gives no message when a 422 has none', async () => {
    servers.apiAnswers = [{ status: 422, body: { violations: [{}] } }];

    await expect(request('POST', '/api/me', { body: {} })).rejects.toHaveProperty('violations', []);
  });
});
