# 0023. Rankings

- Status: Accepted (amends 0021 and 0022), amended by 0024, 0025 and 0029
- Date: 2026-12-22

## Context

The sessions are on the API with their best speeds (ADR 0021). A sailor wants to
compare themselves with the others, for a boat type and a distance, everywhere or
in one record area (#6). The best speeds sent by the phone come from anywhere in
the session: they say nothing about an area.

## Decision

- **Definition**: a ranking has one boat type, one of the 4 distances of
  ADR 0007, and an area or none. Each sailor is there once, with their best
  speed. « Autre » has no ranking, because it mixes different boats.
- **Order**: the stored speed, not the rounded one of the screen. For the same
  speed, the older session is first. Two sailors never share a rank.
- **One resource**: `GET /api/rankings?boatType=…&distance=…&area=…` answers one
  object, with `entries` (the first 100 sailors) and `me` (the line of the sailor
  who asks, at any rank, or null). There is no pagination.
- **What the others see**: the rank, the nickname, the speed and the day, in the
  time zone of Paris. The response has no time of day, no identifier and no track.
- **« Partout » uses the best speeds sent by the phone**, as ADR 0021 says.
- **The API computes the best speeds in an area** from the points of the session.
  A run also stops at a point outside the area, so a run that is partly outside
  doesn't count. PostGIS finds the points inside, and `App\Speed` has the
  calculation of ADR 0007 in PHP.
- **Same results in the two apps**: `api/tests/Fixtures/best-speeds.json` has
  tracks with their best speeds. The tests of the two apps read this file, with a
  tolerance of 0.1 kn.
- **Another algorithm in PHP**: the window of `best.ts` took 8.5 s for a session
  of 36,000 points, and 123 s with a slow drift. The phone spreads this work over
  the session, the API does it at once. `App\Speed\Run` uses the lower convex hull
  of the distance over the time, which tests each point a few times only. It takes
  about 0.3 s for the same sessions, and the result is as exact.
- **Table `speed_session_area_best`**: one row for each area that the track of a
  session crosses, written in the same transaction as the session. A row can have
  four nulls: it says that the calculation is done.
- **The rankings aren't stored.** One SQL query reads them from the best speeds.
- **A sailor can take a session out of the rankings**, and put it back:
  `PATCH /api/speed_sessions/{id}` with `{"ranked": false}`. It changes the
  column `ranked` and deletes nothing. The next best session of the sailor takes
  its place. This is the only field of a session that changes: ADR 0021 still
  applies to the others.
- **A command for the other cases**: `bin/console app:area-bests:compute` fills
  the rows that are missing. With `--area=<id>`, it computes one area again.
- **No spatial index**, although ADR 0022 expected one with the first spatial
  query. The upload compares one session, found by its key, with a few areas.

## Alternatives

- Use the best speeds of the phone for the areas: a sailor would get a record on a
  lake with a run sailed elsewhere.
- Send the areas to the phone, and compute there: the phone may not have them on
  the water, and a new area would need every phone to compute again.
- Compute in SQL: the calculation would be hard to read and to test.
- Run the command at each deployment: there is no real data yet.

## Consequences

- **The command must be run by hand** (with `kubectl exec` in production) after
  this release for the sessions that are already there, and after an area is
  added. After the outline of an area changes, run it with `--area`. Until then,
  the rankings of the area are incomplete or wrong. « Partout » doesn't need it.
- In the test environment, the `PUT` of a session of 36,000 points takes 0.8 s
  outside the areas, and 1.5 s in one area.
- A modified app can send a wrong best speed for « Partout ». In an area, it has
  to send wrong points.
- An area is tested at the points, not on the line between them. Between two
  points inside, a boat can cut a corner of the outline.
- The positions are compared on a plane (`geometry`), not on the globe. For an
  area of the size of a lake, the difference is smaller than the error of a GPS.
- Every sailor with a login sees the rankings. Nobody sees them without one.
- A session taken out before a new installation of the app stays out on the API,
  but the phone has no history to show it (ADR 0021).
- The query reads every session of a boat type. It will need an index when there
  are many.
