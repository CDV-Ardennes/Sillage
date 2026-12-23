# 0025. Courses timed between two lines

- Status: Accepted (amends 0021 and 0023), amended by 0029
- Date: 2026-12-22

## Context

The rankings compare average speeds (ADR 0023). The sailors of the club also race
between two lines, such as the « Classique du Lac », and want their best time and
their place on it (#27). A normal session that crosses the lines must count,
without any action from the sailor.

## Decision

### A course

- A course has a name, a start line, a finish line and a direction. A line is
  straight: a GeoJSON `LineString` of two points. The two lines don't cross.
- `one_way` goes from the start line to the finish line. `any` goes from either line
  to the other. `round_trip` goes from either line to the other, and back.

### A run

- **A crossing** is a segment between two points of the session that cuts a line. Its
  time is interpolated between the two points. When they are more than 10 s apart
  (the gap of ADR 0007), the boat crossed the line, but the time isn't known.
- **The start is flying**: the time runs from the last crossing of the first line to
  the next crossing of the last one.
- **A round trip** has three crossings: a line, the other one, the first one again.
  The time includes the turn. The other line can be crossed several times during the
  turn, and one of these times must be known.
- **A crossing without a time gives no run.** An earlier crossing doesn't replace it.
  A gap between the lines changes nothing.
- The shortest time of the session counts.

### The calculation

- **The API computes the times** from the points of the session, in `App\Course`. The
  phone computes nothing, and a new course needs no new version of the app.
- PostGIS finds the courses whose two lines are crossed, and PHP finds the run. The
  positions are on a plane, as in ADR 0023: a share of a segment is the same there
  and in meters.
- **Table `speed_session_course_time`**: one row for each course whose two lines are
  crossed, written in the same transaction as the session. A row with two nulls says
  that the calculation is done, and found no run.
- **The time is in milliseconds.** The order uses it. The screens show whole seconds.
- Saving a course in the admin computes its times again in the same transaction, when
  a line or the direction changed. `bin/console app:course-times:compute` fills the
  rows that are missing. With `--course=<id>`, it computes one course again.

### The resources

- `GET /api/courses` gives the courses to the map.
- `GET /api/course_rankings?course=…&boatType=…` has the rules and the shape of
  `/api/rankings`: `entries` and `me`, one line for each sailor, the older session
  first for the same time, no « Autre ». A session taken out of the rankings leaves
  the courses too.
- **What the others see**: the rank, the nickname, the time, the day and the direction
  sailed.
- `GET /api/course_times` gives the times of the sailor who asks, with the
  identifier of each session. It is not a field of `/api/speed_sessions`, which has
  pages: the app shows the times next to the sessions of the phone, and needs them
  all. The phone doesn't store them.

### The admin

- One map draws the two lines. The text of the form is a GeoJSON collection of two
  lines, the start line first. Lines named « Départ » and « Arrivée » are accepted in
  any order.

## Alternatives

- Compute on the phone: the time would be there without network, but moving a line
  would need every phone to compute again.
- Compute in SQL: hard to read and to test, as in ADR 0023.
- Run the command at each deployment: the production database is reset for this
  release, so no session is there before the course.

## Consequences

- A course added by a migration has no times for the sessions that are already there,
  until the command is run by hand.
- A session that arrives while a course is being saved can miss it. The command adds
  it.
- For a session of 36,000 points, the times take 0.05 s.
- The position of a phone is right to a few metres, so a time can be wrong by about a
  second.
- With the direction `any`, the wind of the day favours one direction, and both share
  the ranking.
- When two courses share a line, a touch on the map opens only one of them.
