# 0028. Import from Garmin

- Date: 2026-12-27

## Context

A sailor with a Garmin watch must export files to import their sessions (ADR 0027). They
want to connect their Garmin account once, then pick the new sessions in the app (#9).
The club has a Starter access to the Garmin Connect Developer Program: Garmin sends the
new activities to our API, and gives nothing from before the connection.

The documentation of the portal of Garmin is confidential, and this repository is public.
Everything here comes from public sources:

- [the OAuth 2.0 specification of Garmin](https://developerportal.garmin.com/sites/default/files/OAuth2PKCE.pdf),
  which is open to everyone;
- the open source integrations of
  [c2corg](https://github.com/c2corg/c2c_tracking),
  [Open Wearables](https://github.com/the-momentum/open-wearables) and
  [Strautomator](https://github.com/ramadasnet/strautomator), for the names of the fields
  of the notifications.

## Decision

### The connection

- **The app finishes the login, not the callback.** The API gives the URL of Garmin
  (`POST /api/garmin/connection`). Garmin sends the browser back to
  `/garmin/callback`, which only redirects to `sillage://garmin`. The app then sends the
  code and the `state` with the token of the sailor (`PUT /api/garmin/connection`).
  Otherwise, a sailor could send their link of Garmin to another person, and receive the
  activities of this person.
- **The code is useless elsewhere**: the client secret and the PKCE verifier stay on the
  API. A `state` works once, for 10 minutes, and only for the sailor who started. It is in
  the cache of the API, so a login in progress during a deployment starts again.
- One Garmin account for one sailor, and the reverse.
- **The tokens are encrypted** in the database (`ext-sodium`, XChaCha20-Poly1305), with a
  key from the environment. A token is tied to its row. The API never sends the tokens.
- **Garmin first, then our data.** Disconnecting, deleting the account in the app or in the
  admin: the API removes the registration at Garmin, then deletes. When Garmin doesn't
  answer, it is a `503` and nothing is deleted. The tokens are needed to remove the
  registration, and Garmin requires it.

### The notifications

- `POST /garmin/webhook/{secret}`. Garmin doesn't sign its notifications: the secret of the
  URL is their only proof. Caddy doesn't log the URLs under `/garmin/`.
- **The activity details**, in push: Garmin sends the points in the notification. The API
  filters them and saves them before it answers. There is no copy of the notification and
  no queue, so nothing else is ever stored.
- **What is kept**: the time, the position and the speed of the points, the type, the
  distance and the model of the watch. The heart rate and the rest are dropped on arrival.
- **The types**: sailing, windsurfing, kite, and `OTHER` for the watches without a sailing
  profile.
- **The log tells each notification, and why an activity isn't saved**: its type, or the names
  of the fields of a point. It never has a value or an id of the sailor. Garmin has its own
  logger (`garmin.logger`), because the default one of Symfony only writes the errors. At a
  lower level, the default one would also write the refused URLs, secret included.
- Two classes know the names of the fields: `App\Garmin\NotificationReader` and
  `App\Garmin\TrackReader`.
- A notification received twice changes nothing.
- **The phones of the sailor are told of the new activities** once Garmin has its answer, when the sailor asked for it
  (ADR 0033). A failure there changes nothing for Garmin.
- Garmin can tell a disconnection late, once the sailor is connected again. The API then
  tries the current tokens before it deletes the connection.

### The activities

- They wait in `garmin_activity`, until the sailor imports them or for 90 days after their
  start. An older activity isn't saved on arrival, so a deleted one doesn't come back.
- **The API makes the id of the session**: a UUID v5 of the sailor and of the id of the
  activity. The phone saves the session under this id, then sends it as in ADR 0020. The
  API then deletes the activity, and doesn't offer it again. The phone has nothing to
  confirm. The namespace in `App\Garmin\NotificationHandler` never changes.
- **The phone computes** the filter and the best speeds, as for a file (ADR 0027). It also
  hides the activities that overlap one of its sessions.
- The sailor ticks the sessions to import. The others are ignored, and can come back.
- `source` is `garmin`. The model of the watch stays on the phone, in the column `device`.
- The app reads Garmin at launch, on return to the screen and on demand. Never during a
  measurement.

### The daily job

- **A CronJob of Kubernetes** runs `app:garmin:maintain` each night. It renews the tokens
  30 days before their end, deletes the old activities, and reads what became of the push
  notifications (ADR 0033). The API still has no worker (ADR 0016).
- Garmin replaces the refresh token at each renewal. The row is locked meanwhile.

### The secrets

`GARMIN_CONNECT_CLIENT_ID`, `GARMIN_CONNECT_CLIENT_SECRET`, `GARMIN_WEBHOOK_SECRET` and
`GARMIN_TOKEN_KEY` (`openssl rand -hex 32` for the last two). The deployment stops without
them.

## Alternatives

- The FIT file of each activity: exact, but it has the heart rate, and the API would need a
  FIT parser or a queue to download it. It stays the solution if the details lack points.
- Messenger and a worker: a permanent pod, for one job a day.
- Delete the account even when Garmin doesn't answer, and try again each day: the tokens
  would outlive the account.

## Consequences

- No public source reads the field of the speed (`speedMetersPerSecond`). A real activity
  confirmed its name on 2026-12-27. It must still be compared with its FIT file: every
  point, and the best speeds within 0.1 kn.
- An outage at Garmin blocks the deletion of the accounts connected to it.
- When `GARMIN_TOKEN_KEY` is lost or changes, the tokens can't be read: the sailors can't
  disconnect in the app nor delete their account, until the rows of `garmin_connection` are
  deleted by hand.
- Whoever has the secret of the URL can send false activities. To change it: the secret of
  GitHub, a deployment, then the portal of Garmin.
- The API trusts the points of Garmin, as it trusts those of the app (ADR 0020).
- Disconnecting deletes the activities that aren't imported, and ends the push notifications.
  The sessions stay.
- An activity that overlaps a session of a former phone is offered on the new one, because
  the history doesn't come back from the API (ADR 0020).
- The redirect URL and the URL of the notifications are set by hand in the portal.
