# 0031. Deletion of a session

- Status: Accepted (amends 0020, 0021 and 0028)
- Date: 2026-12-23

## Context

A sailor wants to delete a measurement started by mistake, a trip in the car or a wrong
import (#40). Until now they could only take it out of the rankings (ADR 0023), and it
blocked the import of the same trip from their watch (ADR 0027). There is often no network
on the water, and a request can be cut at any moment (ADR 0021).

## Decision

### On the phone

- **The phone deletes at once**, without network: the session and its points leave the
  database. It can't be undone, so the app asks for a confirmation.
- **The deletions that the API doesn't know yet** are in the table `deleted_session` (`id`,
  `profile_id`). It is written in the same transaction as the deletion.
- **A session that looks unsent is also in this table**: the API can have saved it although
  its answer was lost. A session without a sailor was never sent, so the phone only
  deletes it.
- **When**: at the same moments as the sessions (ADR 0021), without any action from the
  sailor. A logout keeps the waiting deletions for the next login of the same sailor. The
  deletion of the account removes them.

### The order of the requests

- **The deletions first, then the sessions, one request at a time.** A file imported again
  has the same id as the deleted session. A deletion never runs while a session is being
  sent, and doesn't stop this sending: the API could save the session after its deletion.
- A session whose id waits in `deleted_session` isn't sent, and isn't marked as sent.
  Otherwise, a file imported again during the sending of its former session would look
  sent, then be deleted from the API.
- `204` and `404` both end a deletion. After another error, it waits one minute as the
  sessions do, and doesn't hold them.

### On the API

- **`DELETE /api/speed_sessions/{id}`**: `204`, or `404` for an unknown session and for the
  one of another sailor.
- **The row is deleted, and no trace is kept.** The best speeds in the areas and the times
  on the courses follow (`ON DELETE CASCADE`). The rankings are computed at each request, so
  the next best session of the sailor takes its place.
- **An activity of Garmin with the same id becomes an ignored one**, and the answer is
  `204` even without a session. The activity is still there when the session wasn't sent
  yet. The sailor can bring it back in the app, as any ignored activity.

### Garmin in the app

- The app hides the activities whose id is in `deleted_session`. After the deletion on the
  API, it forgets the activity and reads Garmin again.

## Alternatives

- Delete on the API first, as for the rankings (ADR 0023): nothing to remember on the
  phone, but it doesn't work without network.
- A column `deleted_at` on the session of the phone: each query must leave these rows out,
  and the same file can't be imported again before the network comes back.
- Keep the ids of the deleted sessions on the API: the sending order would not matter, but
  the same file could never be imported again.

## Consequences

- Until the API knows the deletion, the results stay in the rankings. Uninstalling the app
  before that leaves the session on the API.
- A session that is only on the API, after a change of phone, can't be deleted: the history
  doesn't come back to the phone (ADR 0021). Only the deletion of the account removes it.
- The same file imported on two phones is one session on the API. After its deletion on one
  phone, the other still shows it as sent. A phone that hadn't sent it yet sends it, and the
  session is back.
- A session of Garmin already sent can't be imported again from the list of activities,
  because the API has deleted the activity. Its FIT file can still be imported.
- When Garmin sends again the notification of such an activity, the API offers it again: it
  doesn't know that the session existed.
- When a sending is cut while the API is saving the session, and the deletion arrives before
  the end of this saving, the session stays on the API. The phone sends the deletion once
  the request has failed, so this only lasts for the time of one saving.
- The new table is in SQLite only, without native code: the testers keep their APK.
