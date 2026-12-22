/**
 * The tokens of the sailor (ADR 0014): the refresh token is in the secure store, the access token in memory only.
 */
import * as SecureStore from 'expo-secure-store';

import { LoginExpiredError, refreshTokens, type Tokens } from '@/auth/coupee';
import { ACCESS_TOKEN_MARGIN_MS } from '@/constants/auth';

const REFRESH_TOKEN_KEY = 'refresh-token';

let refreshToken: string | null = null;
let access: { token: string; expiresAt: number } | null = null;
let refreshing: Promise<string> | null = null;
let onLoginExpired: () => void = () => {};

/** Called when Coupée refuses the refresh token, whatever the request that needed it. */
export function setLoginExpiredListener(listener: () => void): void {
  onLoginExpired = listener;
}

function keep(tokens: Tokens): void {
  refreshToken = tokens.refreshToken;
  access = {
    token: tokens.accessToken,
    expiresAt: Date.now() + tokens.expiresIn * 1000 - ACCESS_TOKEN_MARGIN_MS,
  };
}

/** Reads the refresh token at launch. False when nobody is logged in. */
export async function restoreTokens(): Promise<boolean> {
  refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);

  return refreshToken !== null;
}

/** After a login. */
export async function saveTokens(tokens: Tokens): Promise<void> {
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
  refreshing = null;
  keep(tokens);
}

export async function deleteTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  refreshToken = null;
  access = null;
  refreshing = null;
}

export function getRefreshToken(): string | null {
  return refreshToken;
}

/**
 * An access token that is still valid, null when nobody is logged in. `refused` is a token that the API has refused:
 * another one is needed. Throws `LoginExpiredError`, or the error of the network.
 */
export async function getAccessToken(refused?: string): Promise<string | null> {
  if (refreshToken === null) {
    return null;
  }
  if (access !== null && access.token !== refused && Date.now() < access.expiresAt) {
    return access.token;
  }
  if (refreshing === null) {
    const current = refresh(refreshToken).finally(() => {
      if (refreshing === current) {
        refreshing = null;
      }
    });
    refreshing = current;
  }

  return refreshing;
}

async function refresh(used: string): Promise<string> {
  let tokens: Tokens;
  try {
    tokens = await refreshTokens(used);
  } catch (error) {
    if (error instanceof LoginExpiredError && refreshToken === used) {
      onLoginExpired();
    }
    throw error;
  }
  // A logout or another login happened meanwhile: these tokens must not come back.
  if (refreshToken !== used) {
    throw new Error('The login has changed');
  }
  keep(tokens);
  if (tokens.refreshToken !== used) {
    // The former token stays in the store after a failure. It works until Coupée refuses it.
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken).catch(() => {});
  }

  return tokens.accessToken;
}
