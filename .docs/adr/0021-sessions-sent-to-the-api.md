# 0021. Sessions sent to the API

- Status: Accepted (amends 0017 and 0020), amended by 0023, 0025, 0027, 0028 and 0031
- Date: 2026-12-22

## Context

The sessions saved on the phone (ADR 0020) must reach the API under the profile
of the sailor (#8): the rankings need them (#6), and a lost phone must not lose
them. There is often no network on the water, and a request can be cut at any
moment, even after the API has saved the session.

## Decision

- **The phone chooses the identifier**: `PUT /api/speed_sessions/{id}` with the
  UUID made at the stop. The API saves the session, or finds the one it already
  has. Both answer `200` with the same body, so a retry never duplicates. The
  first version wins: a finished session doesn't change.
- **The API trusts the best speeds** sent by the app. It doesn't compute them
  again. It checks the shape: an end after the start, at least one point, valid
  points in time order, a known boat type.
- **A sailor only reaches their own sessions.** The session of another one is a
  `404`, for `GET` and for `PUT`. The deletion of the profile deletes them in the
  database (`ON DELETE CASCADE`).
- **The phone remembers what is sent** in the column `uploaded_at`. The Sessions
  tab shows « Envoyée » or « En attente d'envoi ».
- **When**: after the stop, at launch, after a login, when the network comes back
  (`expo-network`), and when the app comes back to the screen. The sailor does
  nothing. One session is sent at a time, the oldest first.
- **Failures**: without network, the app waits for it. After another failure, it
  tries again one minute later while it is open. A session that the API refuses
  (`400`, `404`, `413`, `422`) doesn't block the others, and is sent again at the
  next launch.
- **Sessions recorded without login** go to the first sailor who logs in on the
  phone, and are sent under their profile. This completes the owner rule of
  ADR 0020.
- **No backup of the server for now.** ADR 0017 wanted the backups back before
  sailors record data that they want to keep. The club accepts to start without
  them.

## Consequences

- **If the disk of the server dies, the sessions already sent are lost there.**
  Each phone still has its copy, but it believes that they are sent: nothing sends
  them again. The backups of ADR 0016 remain to do.
- `expo-network` is native code: testers install a new APK.
- The first sailor who logs in on a phone also gets the sessions of anyone who
  used it before, without login.
- Nothing is sent while the app is closed.
- A request that is cut starts again from zero. A day on the water (10 h) is about
  3.4 MB of JSON. A request has 5 minutes.
- A wrong best speed can be sent by a modified app. The rankings can compute them
  again from the points if needed.
- The history doesn't come back from the API to a new phone.
