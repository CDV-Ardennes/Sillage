# 0032. Display units

- Date: 2026-12-23

## Context

The app showed knots and nautical miles only. Many windsurfers and kitesurfers think in
km/h (#44). The best speeds are stored, sent and ranked in knots (ADR 0007, 0020), and the
phone and the API must keep the same values.

## Decision

- **Two choices**: knots and nautical miles, the default, or km/h and kilometers. The speeds
  and the distances change together.
- **Only the display converts.** Speeds stay in knots and distances in meters in the
  calculations, in the database of the phone and in the API. `src/speed/format.ts` converts the
  unrounded value just before it is formatted: 1 knot is exactly 1.852 km/h. One decimal in
  both units.
- **The choice belongs to the phone**: the key `units` of `expo-sqlite/kv-store`, next to the
  last boat type (ADR 0020). It works without network and without login, and a logout keeps it.
  An unknown value is read as knots.
- **An external store** (`src/units/units.ts`), so that every screen follows a change at once,
  also during a measurement.
- **The reference distances keep their names**, 100 m, 500 m, 1000 m and 1 mille: they are the
  names of the rankings, the same for every sailor.
- **The unit is always written** next to a speed or above a list. The screen readers get it in
  full: « kilomètres par heure ».
- **Web**: no speed is shown, so there is no choice (`units.web.ts`).

## Alternatives

- Keep the choice in the profile, on the API: it would follow the sailor to another phone, but
  it needs a login and the network for a simple display preference.
- Store km/h too: two values for one result, which rounding could make different.

## Consequences

- Two sailors can read different numbers for the same record. The unit explains why.
- After a new installation, the app is back to knots.
- `129,6` km/h (70 kn) is one digit wider than `70,0`. The live speed keeps its size up to
  `99,9`, and gets smaller from 100 km/h.
- A new screen that shows a speed or a distance must read `useUnits()`. The formatters ask for
  the units, so that a forgotten one fails the type check.
