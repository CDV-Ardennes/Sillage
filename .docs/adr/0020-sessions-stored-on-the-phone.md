# 0020. Sessions stored on the phone

- Status: Accepted (amends 0005 and 0007), amended by 0021, 0027 and 0031
- Date: 2026-12-22

## Context

A session must stay after the stop, with its boat type, its best speeds and its
track, and be listed without network (issue #5). It will then be sent to the API
(#8). Until now a session lived in memory only (ADR 0005), and so did its best
speeds (ADR 0007). Several sailors can log in on the same phone (ADR 0014).

## Decision

- **SQLite with `expo-sqlite`** (Expo SDK 58), in the file `sillage.db`
  (`src/sessions/database.ts`). The last boat type is a preference of the phone:
  it is in `expo-sqlite/kv-store`.
- **Two tables**, `speed_session` and `fix`, drawn in `.docs/mpd-mobile.mermaid`.
  Times are integers in milliseconds, best speeds are in knots, the speed of a
  point is the Doppler speed in m/s.
- **Migrations**: a list of SQL steps. `PRAGMA user_version` holds the number of
  steps already done, and each step runs in a transaction with its new version. A
  published step never changes.
- **Points**: those kept by the filter, before the median. This is the input of
  the best speeds (ADR 0007), so they can be computed again.
- **Written once, at the stop**, in one synchronous transaction: the session and
  its whole track, or nothing. The track stays in memory until then. Killing the
  app ends the session without saving it, as before.
- **A session without a valid point isn't saved**, and the result says so.
- **Identifier**: a UUID v7 made on the phone from the start time. `expo-crypto`
  only makes v4, so `src/sessions/uuid.ts` builds it from its random bytes.
- **Owner**: `profile_id` is the profile at the start of the session, null in a
  build without login. The app only lists the sessions of the current sailor. A
  logout keeps them for the next login. The deletion of the account deletes them.
- **The result waits for the sailor**: an expired login replaces the speed screen
  only once the result is closed. This extends the rule of ADR 0014.
- **Web**: nothing is saved, and SQLite isn't loaded (`storage.web.ts`).

## Consequences

- `expo-sqlite` is native code: testers install a new APK.
- A crash or an empty battery loses the running session.
- The write blocks the app for a moment. With the SQLite of Node.js on a computer,
  36,000 points (10 h) take about 60 ms. It hasn't been measured on a phone.
- The sessions recorded without login aren't listed once the build has a login.
  Giving them to a sailor is left to #8.
- The database isn't encrypted, and the system backup of the phone can include it.
- A lost phone loses its sessions until #8 sends them to the API.
- The tests run the real SQL with `node:sqlite`.
