# 0022. Track storage on the API

- Status: Accepted, amended by 0023
- Date: 2026-12-22

## Context

A session has one GPS point per second: 3,600 points an hour. Each one has a time,
a position, a speed and an accuracy (ADR 0020). The rankings will ask which part
of a session is in a record area (#6), and the best speeds must stay possible to
compute again. A point is never read or changed alone.

## Decision

- **One row per session**, in `speed_session`, with two columns for its points:
  - `fixes`, `jsonb`: every point as the phone sent it, in time order. This is
    the source.
    `{"time": 1766300001000, "latitude": 49.77, "longitude": 4.72, "speed": 5.25, "accuracy": 4}`,
    with the time in milliseconds UTC, the speed in m/s and the accuracy in
    meters, null when it is unknown.
  - `track`, `geography(LineString, 4326)`: the positions only, built from `fixes`
    when the session is saved, for the spatial queries. It is null for a session
    with one point, because a line needs two.
- **Objects, not arrays of numbers**, in the JSON of the API and of the database:
  they read without a legend, and a field can be added.
- **Doctrine**: `App\Doctrine\GeoJsonLineStringType`. It shares
  `App\Doctrine\GeoJsonType` with the polygons of ADR 0010.
- **The points are only in `GET /api/speed_sessions/{id}`.** The list doesn't have
  them, and doesn't read them from the database: its query fills the DTO
  (`SELECT NEW` in DQL), because mapping the entity loads every column.
- **One validation constraint for the whole list** (`App\Validator\Fixes`), with at
  most 100,000 points. One constraint per point would be too slow.

## Alternatives

- One row per point: 36,000 rows for a day on the water, always read together.
- `LineStringZM`, with the time and the speed as third and fourth dimensions: no
  place for the accuracy, and hard to read.
- TimescaleDB, or files in an object storage: more infrastructure than the volume
  needs.

## Consequences

- The positions are stored twice. A session never changes, so the two can't differ.
- A session of 36,000 points is 3.4 MB of JSON. In the test environment, the `PUT`
  takes about 0.4 s.
- There is no spatial index yet. The first spatial query will bring it.
