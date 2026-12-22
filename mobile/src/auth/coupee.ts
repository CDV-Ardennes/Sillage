/** The OpenID Connect exchanges with Coupée (ADR 0014). Nothing is kept here. */
import {
  AuthRequest,
  exchangeCodeAsync,
  fetchDiscoveryAsync,
  Prompt,
  refreshAsync,
  TokenError,
  type DiscoveryDocument,
  type TokenResponse,
} from 'expo-auth-session';

import {
  COUPEE_CLIENT_ID,
  COUPEE_ISSUER,
  LOGOUT_TIMEOUT_MS,
  REDIRECT_URI,
  SCOPES,
} from '@/constants/auth';

export type Tokens = {
  accessToken: string;
  /** Lifetime of the access token in seconds. */
  expiresIn: number;
  refreshToken: string;
};

/** Coupée refuses the refresh token: the sailor must log in again. */
export class LoginExpiredError extends Error {
  constructor() {
    super('The login has expired');
    this.name = 'LoginExpiredError';
  }
}

let discovery: DiscoveryDocument | null = null;

async function discover(): Promise<DiscoveryDocument> {
  discovery ??= await fetchDiscoveryAsync(COUPEE_ISSUER);

  return discovery;
}

/** An error page in JSON has no tokens. */
function toTokens(response: TokenResponse, previousRefreshToken?: string): Tokens {
  const refreshToken = response.refreshToken ?? previousRefreshToken;
  if (!response.accessToken || !refreshToken) {
    throw new Error('Coupée sent no tokens');
  }

  return { accessToken: response.accessToken, expiresIn: response.expiresIn ?? 0, refreshToken };
}

/**
 * Opens Coupée in the system browser. Null when the sailor closes the browser.
 * `askCredentials` ignores a session that is still open in the browser.
 */
export async function logInWithCoupee(askCredentials: boolean): Promise<Tokens | null> {
  const endpoints = await discover();
  const request = new AuthRequest({
    clientId: COUPEE_CLIENT_ID,
    redirectUri: REDIRECT_URI,
    scopes: SCOPES,
    ...(askCredentials && { prompt: Prompt.Login }),
  });
  const result = await request.promptAsync(endpoints);
  if (result.type === 'error') {
    throw result.error ?? new Error('Coupée refused the login');
  }
  if (result.type !== 'success') {
    return null;
  }

  return toTokens(
    await exchangeCodeAsync(
      {
        clientId: COUPEE_CLIENT_ID,
        redirectUri: REDIRECT_URI,
        code: result.params.code,
        extraParams: { code_verifier: request.codeVerifier ?? '' },
      },
      endpoints,
    ),
  );
}

/** Throws `LoginExpiredError` when Coupée refuses the token, any other error when it can't answer. */
export async function refreshTokens(refreshToken: string): Promise<Tokens> {
  const endpoints = await discover();
  try {
    return toTokens(
      await refreshAsync({ clientId: COUPEE_CLIENT_ID, refreshToken }, endpoints),
      refreshToken,
    );
  } catch (error) {
    if (error instanceof TokenError && error.code === 'invalid_grant') {
      throw new LoginExpiredError();
    }
    throw error;
  }
}

/** Ends the session in Coupée, in the app and in the browser. Gives up after `LOGOUT_TIMEOUT_MS`. */
export async function endCoupeeSession(refreshToken: string): Promise<void> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_resolve, reject) => {
    timeout = setTimeout(() => reject(new Error('Coupée does not answer')), LOGOUT_TIMEOUT_MS);
  });
  try {
    await Promise.race([postLogout(refreshToken), tooLate]);
  } finally {
    clearTimeout(timeout);
  }
}

async function postLogout(refreshToken: string): Promise<void> {
  const { endSessionEndpoint } = await discover();
  if (!endSessionEndpoint) {
    throw new Error('Coupée has no logout endpoint');
  }
  const response = await fetch(endSessionEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: COUPEE_CLIENT_ID,
      refresh_token: refreshToken,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error(`The logout answered ${response.status}`);
  }
}
