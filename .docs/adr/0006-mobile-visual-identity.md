# 0006. Mobile visual identity

- Status: Accepted, amended by 0029
- Date: 2026-12-22

## Context

The mobile app had the look of the Expo starter. Club sailors read it at a
glance on the water, in full sun, with spray and wet hands, and it must look
the same on iOS, Android and web (`PRODUCT.md`).

## Decision

- **Signal flags.** Large flat blocks of flag colors, with square corners, no
  shadow and no gradient. Each color has one job: blue is the ground, white is
  the live value and the controls on the ground, yellow is the best result, red
  is stopping. `DESIGN.md` describes the system.
- **One daylight look.** No dark version: `userInterfaceStyle` is `light`, and
  `Colors` has one set of values. A dark screen reflects the sun.
- **Lexend** (`@expo-google-fonts/lexend`, OFL license), weights 600 and 700,
  loaded in the root layout. It has no tabular figures, so the `Figure`
  component puts each digit in a cell of the same width: a changing value
  doesn't move.
- **One tab bar.** `expo-router/ui` on every platform instead of the native
  tabs, which look different on each system.
- **The screen stays awake** (`expo-keep-awake`) while a session runs and the
  Vitesse tab is shown. It can still be locked by hand, and the measurement
  goes on (ADR 0005).
- **Reanimated in Jest** needs the resolver `react-native-reanimated/jest/resolver`.

## Consequences

- The blue frame around a white field is the P flag, the preparatory signal in
  racing. It is accepted as a layout: the app gives it no meaning.
- The app doesn't follow the dark mode of the system, nor the native look of
  the tab bars.
- Keeping the screen on uses more battery during a session.
- The starter's palette stays in `Colors` until the Explorer tab is removed.
