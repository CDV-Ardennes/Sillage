# 0007. Best average speed over reference distances

- Date: 2026-12-22

## Context

GPS speed sailing ranks sailors on their best average speed over reference distances (#2).
The rankings compare these values, so they need one exact definition. It must also work with
the tracks of Garmin watches: with Smart Recording, a quatix 5 keeps a point every 1 to 10 s,
and seldom waits longer.

## Decision

- **Distances**: 100 m, 500 m, 1000 m and 1 NM (1852 m).
- **Definition**: the best over a distance D is the highest `distance / duration` of all the
  stretches between two fixes that cover **at least** D. The best over a distance is then
  never lower than the best over a longer one.
- **Input**: the fixes kept by the filter of ADR 0005, before the median, which flattens the
  peaks.
- **Distance**: the integral of the Doppler speed, with the mean of the two speeds between two
  fixes (trapezoid). The speed of the last fix alone would give too much while accelerating.
  Positions are not used.
- **Gaps**: a run stops at a gap of more than 10 s between two kept fixes. No stretch crosses
  it.
- **Calculation during a session** (`src/speed/best.ts`, pure and unit tested): each new fix is
  tested against every earlier point of the run, up to 2 × 1852 m plus the longest step (10 s
  at 70 kn) back. This is exact: a longer stretch splits into two stretches of at least 1852 m,
  and one of them is at least as fast.
- **Calculation of a whole track**: the API (ADR 0023) and the imports (ADR 0027) use a faster
  algorithm, with the same results.

## Consequences

- The work for each fix depends on the points in the window, not on the length of the session,
  as long as the boat moves. At rest the window grows by 3,600 points per hour, which is small
  at one fix per second.
- The values can be slightly higher than those of tools that test only the shortest stretch.
- A run goes on across a loss of signal of up to 10 s, with the mean of the speeds before and
  after it. The live speed is still hidden after 5 s (ADR 0005).
- A gap shorter than 10 s isn't enough for a watch: with 8 s, three of the nine sessions of a
  quatix 5 have a best too low or missing.
- The tests use made-up tracks and the FIT files of these sessions, with the speeds recorded by
  the watch. Only the times and the speeds were kept in the files, and the dates were changed.
- The source must have the recorded speed. The FIT files have it, the GPX exports of Strava
  don't, and speeds derived from their positions are less accurate.
