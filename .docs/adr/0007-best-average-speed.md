# 0007. Best average speed over reference distances

- Status: Accepted
- Date: 2026-12-22

## Context

GPS speed sailing ranks sailors on their best average speed over reference
distances (issue #2). The rankings (#6) will compare these values, so they need
one exact definition. The issue defines a best over every stretch of at least
the distance, but suggests a two-pointer window, which tests only the shortest
stretch at each fix and can miss a longer, faster one.

## Decision

- **Distances**: 100 m, 500 m, 1000 m and 1 NM (1852 m).
- **Definition**: the best over a distance D is the highest
  `distance / duration` of all the stretches between two fixes that cover **at
  least** D. The best over a distance is then never lower than the best over a
  longer one.
- **Input**: the fixes kept by the filter of ADR 0005, before the median, which
  flattens the peaks.
- **Distance**: the integral of the Doppler speed, with the mean of the two
  speeds between two fixes (trapezoid). The speed of the last fix alone would
  give too much while accelerating. Positions are not used.
- **Gaps**: a run stops at a gap of more than 2 s between two kept fixes. No
  stretch crosses it.
- **Calculation** (`src/speed/best.ts`, pure and unit tested): each new fix is
  tested against every earlier point of the run, up to 2 × 1852 m plus the
  longest step (2 s at 70 kn) back. This is exact: a longer stretch splits into
  two stretches of at least 1852 m, and one of them is at least as fast.
- **Life**: the bests stay in memory after the stop, for the result (#5), until
  the next start. They are not saved.

## Consequences

- The work for each fix depends on the points in the window, not on the length
  of the session, as long as the boat moves. At rest the window grows by 3,600
  points per hour, which is small at one fix per second.
- The values can be slightly higher than those of tools that test only the
  shortest stretch.
- Two fixes dropped in a row stop a run at one fix per second.
- Tracks recorded with fewer points give no best. The Smart Recording of Garmin
  watches leaves most points more than 2 s apart: the Garmin import (#9) has to
  deal with it.
- The tests use made-up tracks, and speeds derived from the positions of watch
  tracks. The calculation still has to be checked with recorded Doppler speeds.
