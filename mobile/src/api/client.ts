/** Requests to the Sillage API (JSON-LD with Hydra), with the access token of the sailor (ADR 0014). */
import { getAccessToken } from '@/auth/tokens';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type RequestOptions = { body?: object; signal?: AbortSignal };

/** The API answered with an error. */
export class ApiError extends Error {
  readonly status: number;
  /** The messages of a 422, in French: the app shows them as they are (ADR 0004). */
  readonly violations: readonly string[];

  constructor(message: string, status: number, violations: readonly string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.violations = violations;
  }
}

/** The base URL of the API, null in a build without API. */
export function getApiUrl(): string | null {
  const url = process.env.EXPO_PUBLIC_API_URL;

  return url ? url.replace(/\/+$/, '') : null;
}

/** Sends a request, and throws an `ApiError` for an error status. */
export async function request(
  method: Method,
  path: string,
  { body, signal }: RequestOptions = {},
): Promise<Response> {
  const baseUrl = getApiUrl();
  if (baseUrl === null) {
    throw new Error('EXPO_PUBLIC_API_URL is not set');
  }

  const send = (token: string | null) =>
    fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Accept: 'application/ld+json',
        ...(token !== null && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && {
          'Content-Type':
            method === 'PATCH' ? 'application/merge-patch+json' : 'application/ld+json',
        }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });

  const token = await getAccessToken();
  let response = await send(token);
  if (response.status === 401 && token !== null) {
    response = await send(await getAccessToken(token));
  }
  if (!response.ok) {
    throw new ApiError(
      `${method} ${path} answered ${response.status}`,
      response.status,
      response.status === 422 ? await readViolations(response) : [],
    );
  }

  return response;
}

/** What the API sends is not trusted: `isMember` checks each member before the app uses it. */
export async function fetchCollection<T>(
  path: string,
  isMember: (value: unknown) => value is T,
  signal?: AbortSignal,
): Promise<T[]> {
  const response = await request('GET', path, { signal });
  const payload: unknown = await response.json();
  if (!isCollection(payload) || !payload.member.every(isMember)) {
    throw new Error(`GET ${path} answered an unexpected payload`);
  }

  return payload.member;
}

function isCollection(value: unknown): value is { member: unknown[] } {
  return (
    typeof value === 'object' && value !== null && 'member' in value && Array.isArray(value.member)
  );
}

async function readViolations(response: Response): Promise<string[]> {
  const payload: unknown = await response.json().catch(() => null);
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('violations' in payload) ||
    !Array.isArray(payload.violations)
  ) {
    return [];
  }

  return payload.violations.flatMap((violation: unknown) =>
    typeof violation === 'object' &&
    violation !== null &&
    'message' in violation &&
    typeof violation.message === 'string'
      ? [violation.message]
      : [],
  );
}
