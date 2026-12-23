# 0025. Courses timed between lines

- Date: 2026-12-23

## Context

The rankings compare average speeds (ADR 0023). The sailors of the club also race
between two lines, such as the « Classique du Lac », and want their best time and
their place on it (#27). Some courses follow a route, such as a detour around an
island, and not the shortest way (#35). A normal session that crosses the lines must
count, without any action from the sailor.

## Decision

### A course

- A course has a name, a start line, up to 10 intermediate lines, a finish line and a
  direction. A line is straight, with two points. No line crosses another one.
- **The lines are in one column, in order**: `lines`, a `MultiLineString`. The first one
  is the start line, the last one is the finish line, and the others have the numbers 1,
  2, 3…
- **Every line must be crossed, in order.** `one_way` goes from the start line to the
  finish line. `any` does the same, or the reverse. `round_trip` goes from either end to
  the other, and back: all the lines, then all of them again in reverse.
- A line can be crossed from either side.

### A run

- **A crossing** is a segment between two points of the session that cuts a line. Its
  time is interpolated between the two points. When they are more than 10 s apart
  (the gap of ADR 0007), the boat crossed the line, but the time isn't known.
- **The start is flying**: the time runs from the last possible crossing of the first line
  to the next crossing of the last one, with all the others in order between them.
- **A line crossed out of its turn changes nothing.** A sailor who missed the line 1 goes
  back, crosses it, then crosses the line 2 again.
- **The split times** are the times since the start at each line between the first one and
  the last one, in the order sailed. A line crossed several times in its turn has the
  first of these times.
- **A round trip** includes the turn, which has a split time too.
- **A crossing of the first or of the last line without a time gives no run.** An earlier
  crossing doesn't replace it. At the other lines, the turn included, one crossing with a
  time in the turn of the line is enough. A gap between the lines changes nothing.
- The shortest time of the session counts.

### The calculation

- **The API computes the times** from the points of the session, in `App\Course`. The
  phone computes nothing, and a new course needs no new version of the app.
- PostGIS finds the courses whose first and last lines are crossed. PHP checks the others
  and finds the run: it follows each way to sail the course as a list of lines. The
  positions are on a plane, as in ADR 0023: a share of a segment is the same there
  and in meters.
- **Table `speed_session_course_time`**: one row for each course whose first and last
  lines are crossed, written in the same transaction as the session. A row with two nulls
  says that the calculation is done, and found no run.
- **The column `splits`** has the split times only, as a list. The direction sailed and the
  lines of the course tell where each one was taken: they can't change without a new
  calculation.
- **The time is in milliseconds.** The order uses it. The screens show whole seconds.
- Saving a course in the admin computes its times again in the same transaction, when
  a line or the direction changed. `bin/console app:course-times:compute` fills the
  rows that are missing. With `--course=<id>`, it computes one course again.

### The resources

- `GET /api/courses` gives the courses to the map: `startLine`, `finishLine` and
  `intermediateLines`, all from `lines`.
- `GET /api/course_rankings?course=…&boatType=…` has the rules and the shape of
  `/api/rankings`: `entries` and `me`, one line for each sailor, the older session
  first for the same time, no « Autre », an optional filter `club`. A session taken out
  of the rankings leaves the courses too.
- **What the others see**: the rank, the nickname, the club, the time, the day and the
  direction sailed.
- `GET /api/course_times` gives the times of the sailor who asks, with the
  identifier of each session. `splits` has the split times, each one with its line: a
  number, or `start` or `finish` at the turn of a round trip. **Only the sailor sees their
  split times**: the rankings don't have them. This resource is not a field of
  `/api/speed_sessions`, which has pages: the app shows the times next to the sessions of
  the phone, and needs them all. The phone doesn't store them.

### The admin

- One map draws the lines: the start line, the finish line, then the intermediate ones,
  each added just before the finish line.
- The text of the form is a GeoJSON collection of all the lines. **Only their order
  counts**, and it is the way to change it. The names in the text are ignored, then
  written again.

## Alternatives

- Compute on the phone: the time would be there without network, but moving a line
  would need every phone to compute again.
- Compute in SQL: hard to read and to test, as in ADR 0023.

## Consequences

- A course added by a migration has no times for the sessions that are already there,
  until the command is run by hand.
- A session that arrives while a course is being saved can miss it. The command adds
  it.
- A buoy to round is a line from the buoy to the outside of the turn. A boat that passes
  beyond its end has missed it.
- A session that misses a line shows no time, without the reason.
- A line added to a course can remove the times of the sessions that didn't cross it. To
  keep them, the admin creates another course.
- The round trips computed before the split times have none at the turn, until
  `app:course-times:compute --course=<id>` runs.
- A course can't end on its start line, and can't have the same line twice.
- For a session of 36,000 points, the times take 0.05 s.
- The position of a phone is right to a few metres, so a time can be wrong by about a
  second.
- With the direction `any`, the wind of the day favours one direction, and both share
  the ranking.
- When two courses share a line, a touch on the map opens only one of them.
