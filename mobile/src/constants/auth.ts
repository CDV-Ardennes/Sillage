/** Coupée, the SSO of the CDV Ardennes: the client of the mobile app in its Keycloak realm (ADR 0014). */
export const COUPEE_ISSUER = 'https://coupee.cdv-ardennes.fr/realms/coupee';
export const COUPEE_CLIENT_ID = 'sillage-app';

/** Where Coupée sends the browser back. Its scheme is in `app.json`, and Coupée only accepts this scheme. */
export const REDIRECT_URI = 'fr.cdvardennes.sillage://auth';

/** `offline_access` gives a refresh token that outlives the session of the browser. */
export const SCOPES = ['openid', 'profile', 'offline_access'];

/** An access token is refreshed this long before it expires. */
export const ACCESS_TOKEN_MARGIN_MS = 30_000;

/** Without an answer of Coupée after this time, the logout goes on without it. */
export const LOGOUT_TIMEOUT_MS = 10_000;
