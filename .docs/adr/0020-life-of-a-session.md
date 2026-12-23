# 0020. Life of a session: phone, API, deletion

- Date: 2026-12-23

## Context

A session must stay after the stop, with its boat type, its best speeds and its track, and be listed
without network (#5). It must then reach the API under the profile of the sailor (#8): the rankings need
it, and a lost phone must not lose it. The sailor can also delete it (#40).

There is often no network on the water, and a request can be cut at any moment, even after the API has
saved the session. Several sailors can log in on the same phone (ADR 0014).

## Decision

### On the phone

- **SQLite with `expo-sqlite`**, in the file `sillage.db` (`src/sessions/database.ts`). The tables are in
  `.docs/mpd-mobile.mermaid`. The last boat type and the units (ADR 0032) are preferences of
  the phone: they are in `expo-sqlite/kv-store`.
- **Migrations**: a list of SQL steps. `PRAGMA user_version` holds the number of steps already done, and each
  step runs in a transaction with its new version. A published step never changes.
- **Points**: those kept by the filter, before the median. This is the input of the best speeds (ADR 0007),
  so they can be computed again.
- **Written once, at the stop**, in one synchronous transaction: the session and its whole track, or nothing.
  A session without a valid point isn't saved, and the result says so.
- **Identifier**: a UUID v7 made on the phone from the start time (`src/sessions/uuid.ts`). An import has a
  UUID v5 (ADR 0027, 0028).
- **Owner**: `profile_id` is the profile at the start of the session. The app only lists the sessions of the
  current sailor. A logout keeps them for the next login, and the deletion of the account deletes them.
- **Sessions recorded without login** (`profile_id` null) go to the first sailor who logs in on the phone.
- **Web**: nothing is saved, and SQLite isn't loaded (`storage.web.ts`).

### Sending to the API

- **The phone chooses the identifier**: `PUT /api/speed_sessions/{id}`. The API saves the session, or finds the
  one it already has. Both answer `200` with the same body, so a retry never duplicates.
- **The first version wins**: a saved session doesn't change, except its place in the rankings (ADR 0023).
- **The API trusts the best speeds** sent by the app. It checks the shape: an end after the start, at least one
  point, valid points in time order, a known boat type.
- **A sailor only reaches their own sessions.** The session of another one is a `404`, for every operation.
- **The phone remembers what is sent** in the column `uploaded_at`.
- **When**: after the stop, at launch, after a login, when the network comes back (`expo-network`), and when the
  app comes back to the screen. The sailor does nothing. One request is sent at a time, the oldest session first.
- **Failures**: without network, the app waits for it. After another failure, it tries again one minute later
  while it is open. A session that the API refuses (`400`, `404`, `413`, `422`) doesn't block the others, and is
  sent again at the next launch.

### On the API

- **One row per session**, in `speed_session`, with two columns for its points:
  - `fixes`, `jsonb`: every point as the phone sent it, in time order. This is the source.
    `{"time": 1766300001000, "latitude": 49.77, "longitude": 4.72, "speed": 5.25, "accuracy": 4}`, with the time
    in milliseconds UTC, the speed in m/s and the accuracy in meters, null when it is unknown.
  - `track`, `geography(LineString, 4326)`: the positions only, built from `fixes` when the session is saved, for
    the spatial queries. It is null for a session with one point, because a line needs two.
- **Objects, not arrays of numbers**, in the JSON of the API and of the database: they read without a legend, and a
  field can be added.
- **The points are only in `GET /api/speed_sessions/{id}`.** The query of the list fills the DTO (`SELECT NEW` in
  DQL), because mapping the entity loads every column.
- **One validation constraint for the whole list** (`App\Validator\Fixes`), with at most 100,000 points. One
  constraint per point would be too slow.

### Deletion

- **The phone deletes at once**, without network, after a confirmation. The table `deleted_session` holds the
  deletions that the API doesn't know yet, and is written in the same transaction.
- **A session that looks unsent is also in this table**: the API can have saved it although its answer was lost. A
  session without a sailor was never sent, so the phone only deletes it.
- The deletions are sent at the same moments as the sessions. A logout keeps them for the next login of the same
  sailor, and the deletion of the account removes them.
- **The deletions first, then the sessions, one request at a time.** A file imported again has the same id as the
  deleted session. A deletion never runs while a session is being sent, and doesn't stop this sending: the API could
  save the session after its deletion.
- A session whose id waits in `deleted_session` isn't sent, and isn't marked as sent.
- **`DELETE /api/speed_sessions/{id}`**: `204`, or `404` for an unknown session. Both end the deletion on the phone.
  Another error is tried again one minute later, and doesn't hold the sessions.
- **The row is deleted, and no trace is kept.** The best speeds in the areas and the times on the courses follow
  (`ON DELETE CASCADE`).
- **An activity of Garmin with the same id becomes an ignored one** (ADR 0028), and the answer is `204` even without a
  session. The app hides the activities whose id is in `deleted_session`, then reads Garmin again.

## Alternatives

- One row per point in PostgreSQL: 36,000 rows for a day on the water, always read together.
- `LineStringZM`, with the time and the speed as dimensions: no place for the accuracy, and hard to read.
- TimescaleDB, or files in an object storage: more infrastructure than the volume needs.
- Delete on the API first: nothing to remember on the phone, but it doesn't work without network.
- A column `deleted_at` on the phone: the same file can't be imported again before the network comes back.
- Keep the ids of the deleted sessions on the API: the same file could never be imported again.

## Consequences

- **The history doesn't come back from the API to a new phone.** A session that is only on the API can't be deleted
  either: only the deletion of the account removes it.
- **Nothing sends again a session already sent.** If the server loses its database, which has no backup (ADR 0016), the
  copies of the phones stay on the phones.
- A crash or an empty battery loses the running session.
- Nothing is sent while the app is closed. A request that is cut starts again from zero. A day on the water (10 h,
  36,000 points) is about 3.4 MB of JSON, and a request has 5 minutes.
- The database of the phone isn't encrypted, and the system backup of the phone can include it.
- The first sailor who logs in on a phone also gets the sessions of anyone who used it before, without login.
- A modified app can send a wrong best speed.
- The positions are stored twice on the API. The points never change, so the two can't differ.
- Until the API knows a deletion, the results stay in the rankings. Uninstalling the app before that leaves the
  session on the API.
- The same file imported on two phones is one session on the API. After its deletion on one phone, the other still
  shows it as sent. A phone that hadn't sent it yet sends it, and the session is back.
- A session of Garmin already sent can't be imported again from the list of activities, because the API has deleted the
  activity. Its FIT file can still be imported. If Garmin sends the notification again, the API offers it again.
- When a sending is cut while the API is saving the session, and the deletion arrives before the end of this saving, the
  session stays on the API.
- The tests of the phone run the real SQL with `node:sqlite`.
