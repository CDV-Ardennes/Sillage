# 0006. Mobile visual identity

- Date: 2026-12-23

## Context

The mobile app had the look of the Expo starter. Club sailors read it at a
glance on the water, in full sun, with spray and wet hands, and it must look
the same on iOS, Android and web (`PRODUCT.md`).

## Decision

- **Signal flags, in soft blocks.** Large flat blocks of flag colors, with
  round corners, no shadow and no gradient. Each color has one job: blue is the
  ground, white is what is read or selected, yellow is the best result, red is
  stopping. Quiet tones of the same colors come with them: a deep blue for what
  waits on the ground, a navy ink and a slate for the texts. `DESIGN.md`
  describes the system.
- **One daylight look.** No dark version: `userInterfaceStyle` is `light`, and
  `Colors` has one set of values. A dark screen reflects the sun.
- **Lexend** (`@expo-google-fonts/lexend`, OFL license), weights 500, 600 and
  700, loaded in the root layout. It has no tabular figures, so the `Figure`
  component puts each digit in a cell of the same width: a changing value
  doesn't move.
- **One tab bar.** `expo-router/ui` on every platform instead of the native
  tabs, which look different on each system. The pages of a club cover it, in a
  stack without animation (ADR 0029).
- **A swipe leads to the next tab**, and the screen follows the finger. It is
  made with Gesture Handler and Reanimated on the headless tabs, without the
  native pager. Nothing swipes from the Vitesse screen during a measurement,
  where spray and wet hands touch the screen, and the swipe of the Carte tab
  starts from the band under the map, which needs the same gesture.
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
- The public pages (ADR 0030) have the same look, with their own style sheet: a change of
  the colors or of the corners of the app needs one there.
- In Jest, `jest/setup.ts` takes the UI runtime out of Worklets, which has none
  with the resolver of Reanimated.
