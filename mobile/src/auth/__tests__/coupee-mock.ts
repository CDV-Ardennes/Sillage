/// <reference types="node" />
/**
 * Fakes of the phone, of Coupée, and of the profile and the speed sessions of the API. Usage:
 *
 *   jest.mock('expo-secure-store', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockSecureStore);
 *   jest.mock('expo-web-browser', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockWebBrowser);
 *   jest.mock('expo-crypto', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockCrypto);
 */
import { createHash, randomUUID } from 'node:crypto';

const ISSUER = 'https://coupee.cdv-ardennes.fr/realms/coupee';
const API = 'https://api.example.com';

/** What stays on the phone between two launches. */
export const store = new Map<string, string>();

export const mockSecureStore = {
  getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => void store.set(key, value)),
  deleteItemAsync: jest.fn(async (key: string) => void store.delete(key)),
};

export const mockCrypto = {
  CryptoDigestAlgorithm: { SHA1: 'SHA-1', SHA256: 'SHA-256' },
  CryptoEncoding: { BASE64: 'base64' },
  randomUUID: () => randomUUID(),
  getRandomBytes: (size: number) => new Uint8Array(size).fill(7),
  getRandomValues: (values: Uint8Array) => values.fill(7),
  digestStringAsync: async () => 'challenge',
  digest: async (algorithm: string, data: Uint8Array) =>
    new Uint8Array(createHash(algorithm.replace('-', '')).update(data).digest()).buffer,
};

type Answer = { status: number; body?: unknown };

/** The state of the servers. A test changes it, `resetServers` restores it. */
export const servers = {
  isOnline: true,
  /** The browser is closed before the login. */
  isCancelled: false,
  nickname: null as string | null,
  /** The id of the club of the sailor. Its name is « Club <id> ». */
  club: null as string | null,
  /** Replaces the answers of the token endpoint. */
  tokenAnswer: null as Answer | null,
  /** Replaces the next answers of `/api/me`, in order. */
  apiAnswers: [] as Answer[],
  /** Replaces the next answers of `/api/speed_sessions`, in order. Null: the answer is lost, after the session is saved. */
  uploadAnswers: [] as (Answer | null)[],
  /** Replaces the next answers to the deletions of a session, in order. Null: the answer is lost, after the deletion. */
  deletionAnswers: [] as (Answer | null)[],
  /** The body of each session that the API has, by id. */
  speedSessions: new Map<string, Record<string, unknown>>(),
  /** The refresh tokens that Coupée accepts. */
  sessions: new Set<string>(),
  issued: 0,
  /** `METHOD path token` for the API, the endpoint for Coupée. */
  requests: [] as string[],
  /** The query of the last page opened in the browser. */
  authorization: null as URLSearchParams | null,
};

export const mockWebBrowser = {
  openAuthSessionAsync: jest.fn(async (url: string, redirectUri: string) => {
    servers.authorization = new URL(url).searchParams;
    if (servers.isCancelled) {
      return { type: 'cancel' };
    }

    return {
      type: 'success',
      url: `${redirectUri}?code=code&state=${servers.authorization.get('state')}`,
    };
  }),
  openBrowserAsync: jest.fn(async (_url: string) => ({ type: 'opened' })),
  maybeCompleteAuthSession: jest.fn(),
  dismissAuthSession: jest.fn(),
};

function issueTokens(): Answer {
  servers.issued += 1;
  const refreshToken = `refresh-${servers.issued}`;
  servers.sessions.add(refreshToken);

  return {
    status: 200,
    body: {
      access_token: `access-${servers.issued}`,
      refresh_token: refreshToken,
      expires_in: 300,
      token_type: 'Bearer',
    },
  };
}

function answerCoupee(endpoint: string, body: URLSearchParams): Answer {
  servers.requests.push(endpoint);
  switch (endpoint) {
    case '/.well-known/openid-configuration':
      return {
        status: 200,
        body: {
          authorization_endpoint: `${ISSUER}/auth`,
          token_endpoint: `${ISSUER}/token`,
          end_session_endpoint: `${ISSUER}/logout`,
        },
      };
    case '/token':
      if (servers.tokenAnswer !== null) {
        return servers.tokenAnswer;
      }
      if (
        body.get('grant_type') === 'refresh_token' &&
        !servers.sessions.has(body.get('refresh_token') ?? '')
      ) {
        return { status: 400, body: { error: 'invalid_grant' } };
      }
      return issueTokens();
    case '/logout':
      servers.sessions.clear();
      return { status: 204 };
    default:
      throw new Error(`Unexpected endpoint: ${endpoint}`);
  }
}

function answerUpload(id: string, body: string | null): Answer {
  const next = servers.uploadAnswers.shift();
  if (next) {
    return next;
  }
  servers.speedSessions.set(id, JSON.parse(body ?? '{}'));
  if (next === null) {
    throw new TypeError('Network request failed');
  }

  return { status: 200, body: { id } };
}

function answerDeletion(id: string): Answer {
  const next = servers.deletionAnswers.shift();
  if (next) {
    return next;
  }
  const isFound = servers.speedSessions.delete(id);
  if (next === null) {
    throw new TypeError('Network request failed');
  }

  return { status: isFound ? 204 : 404 };
}

function answerApi(method: string, path: string, body: string | null): Answer {
  if (method === 'PUT' && path.startsWith('/api/speed_sessions/')) {
    return answerUpload(path.slice('/api/speed_sessions/'.length), body);
  }
  if (method === 'DELETE' && path.startsWith('/api/speed_sessions/')) {
    return answerDeletion(path.slice('/api/speed_sessions/'.length));
  }
  const next = servers.apiAnswers.shift();
  if (next !== undefined) {
    return next;
  }
  if (path === '/api/me/club' && servers.nickname !== null) {
    servers.club = method === 'PUT' ? JSON.parse(body ?? '{}').club : null;
    return method === 'PUT' ? { status: 200, body: profileBody() } : { status: 204 };
  }
  if (path !== '/api/me') {
    throw new Error(`Unexpected path: ${path}`);
  }
  if (method === 'POST' || (method === 'PATCH' && servers.nickname !== null)) {
    servers.nickname = JSON.parse(body ?? '{}').nickname;
  } else if (servers.nickname === null) {
    return { status: 404, body: {} };
  } else if (method === 'DELETE') {
    servers.nickname = null;
    return { status: 204 };
  }

  return { status: 200, body: profileBody() };
}

function profileBody(): object {
  const { nickname, club } = servers;

  return {
    '@id': '/api/me',
    id: '019b',
    nickname,
    club: club === null ? null : { id: club, name: `Club ${club}` },
  };
}

/** A new phone, and servers that work. */
export function resetServers(): void {
  store.clear();
  Object.assign(servers, {
    isOnline: true,
    isCancelled: false,
    nickname: null,
    club: null,
    tokenAnswer: null,
    apiAnswers: [],
    uploadAnswers: [],
    deletionAnswers: [],
    speedSessions: new Map(),
    sessions: new Set<string>(),
    issued: 0,
    requests: [],
    authorization: null,
  });
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (!servers.isOnline) {
      throw new TypeError('Network request failed');
    }
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? init.body : null;
    let answer: Answer;
    if (url.startsWith(ISSUER)) {
      answer = answerCoupee(url.slice(ISSUER.length), new URLSearchParams(body ?? ''));
    } else {
      const path = url.slice(API.length);
      const authorization = new Headers(init?.headers).get('Authorization') ?? 'anonymous';
      servers.requests.push(`${method} ${path} ${authorization.replace('Bearer ', '')}`);
      answer = answerApi(method, path, body);
    }

    return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), {
      status: answer.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  process.env.EXPO_PUBLIC_API_URL = API;
}

/** The phone of a sailor who has logged in before. */
export function rememberLogin(nickname: string | null): void {
  store.set('refresh-token', 'refresh-0');
  servers.sessions.add('refresh-0');
  servers.nickname = nickname;
  if (nickname !== null) {
    store.set('profile', JSON.stringify({ id: '019b', nickname }));
  }
}

export function violation(message: string): Answer {
  return { status: 422, body: { violations: [{ propertyPath: 'nickname', message }] } };
}
