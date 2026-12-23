# 0014. Authentication with Coupée

- Status: Accepted, amended by 0024, 0026 and 0029
- Date: 2026-12-22

## Context

ADR 0002 asks for this decision before the first protected resource. The
rankings and the upload of the sessions need to know the sailor (#4, #6, #8).
The members of the clubs have an account on Coupée, the Keycloak of the CDV
Ardennes. The sailors must stay logged in on the water, without network.

## Decision

### Coupée

- The mobile app is the public client `sillage-app` of the realm `coupee`:
  authorization code with PKCE (S256), no secret. It comes back to
  `fr.cdvardennes.sillage://auth`.
- The API is the audience `sillage` of its access tokens.
- Issue #4 has other names (`sillage`, `sillage-api`, `sillage://auth`). The
  names above are those of the realm in production, where `sillage` is the
  client of the future back-office.

### API

- A stateless firewall on `/api` checks the access token with the `oidc` token
  handler of Symfony (`web-token/jwt-library`): signature with the published
  keys of Coupée, issuer, audience and expiry. `OIDC_ISSUER` and
  `OIDC_AUDIENCE` configure it.
- **Every resource needs a token**, except the entrypoint and the documentation.
  This amends ADR 0010: the record areas aren't public anymore.
- There is no user provider: a person without a profile is authenticated, so
  that they can create it.
- `/api/me` is the profile of the person who sends the request. The API finds it
  with the `sub` of the token, and never receives an identifier.
- The table `app_user` keeps the `sub` and the nickname. No name, no email. No
  response contains the `sub`.
- A nickname is unique without regard to the case. The column
  `nickname_canonical` holds its lowercase form with a unique constraint, which
  also decides between two simultaneous requests.
- A nickname only has letters of the Latin alphabet, because some letters of
  other alphabets look the same and could copy a nickname.

### Mobile app

- `expo-auth-session` runs the login in the system browser. The scope
  `offline_access` gives a refresh token that outlives the browser session.
- The refresh token and the last known profile are in `expo-secure-store`. The
  access token stays in memory.
- **Only a refusal of the refresh token by Coupée (`invalid_grant`) logs the
  sailor out.** A missing network, an error of Coupée or a 401 of the API
  doesn't: the API also answers 401 when it can't get the keys of Coupée.
- During a measurement, nothing replaces the speed screen. An expired login waits
  for the end of the measurement.
- The logout sends the refresh token to the logout endpoint of Coupée, which
  also ends the session of the browser. When Coupée can't be reached, the app
  logs out anyway, and the next login asks for the credentials (`prompt=login`).
- **No login without API**: the web version, and a build without
  `EXPO_PUBLIC_API_URL`, work without login and without profile. No production
  API exists yet, and the testers must still measure their speed (ADR 0008).

## Consequences

- A new resource is protected without any configuration. A public one needs a
  rule in `access_control`.
- The login needs a new native build: testers install a new APK.
- When a production API exists, `EXPO_PUBLIC_API_URL` in the EAS environment
  `preview` turns the login on.
- Coupée decides how long a login lasts without use (30 days by default in
  Keycloak).
- After a logout without network, the refresh token stays valid in Coupée until
  it expires, but the phone doesn't have it anymore.
- An access token stays valid until it expires, even after a logout.
- The tests of the API sign their tokens with a key of
  `tests/Support/FakeOidcProvider`.
