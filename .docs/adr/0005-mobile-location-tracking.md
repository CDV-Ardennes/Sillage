# 0005. Use of the location: speed session and map

- Date: 2026-12-22

## Context

The mobile app measures the speed over ground of the sailor during a session that they
start and stop (#1). The measurement must keep running with the screen locked or the app in
the background. The Carte tab shows the position of the user (#3). The app must not use the
location for anything else, nor ask for the "Always" permission.

## Decision

### When

- **The app uses the location in two cases only**: during a speed session, and while the
  Carte tab is on the screen.
- **Permission: "While in use" only.** Only `requestForegroundPermissionsAsync` is called. No
  `ACCESS_BACKGROUND_LOCATION`, no `requestBackgroundPermissionsAsync`. This works because
  the user starts the session from the foreground: `startLocationUpdatesAsync` checks only
  the foreground permission when a `foregroundService` is set on Android, and always on iOS.
  This was read in the code of `expo-location` 58.0: check it again at each upgrade of the
  Expo SDK.

### The session

- **`expo-location` and `expo-task-manager`**: `Location.startLocationUpdatesAsync` with a
  task defined at module top level (`src/speed/session.ts`, imported from the root layout).
  `watchPositionAsync` stops in the background and is not used. Options:
  `BestForNavigation` accuracy, 1 s interval, no distance filter, `OtherNavigation`
  activity, no automatic pause, iOS background indicator, Android foreground service with a
  notification and `killServiceOnDestroy`.
- **Notification permission (Android 13+)**: starting a session asks for `POST_NOTIFICATIONS`
  with React Native's `PermissionsAndroid`, after the location permission. A refusal does not
  stop the session: tracking works without the notification. The notifications of Garmin need
  the same permission (ADR 0033).
- **Config plugin** (`app.json`): `isIosBackgroundLocationEnabled: true`,
  `isAndroidForegroundServiceEnabled: true`, `isAndroidBackgroundLocationEnabled: false`.
  The permission text is native configuration, so it is in French in `app.json`. It names
  both uses.
- **Killing the app ends the session**, without saving it. The task manager restores the
  updates at the next launch, but the session lives in memory: at load, the session module
  stops any started updates.
- **Web**: no measurement (`src/speed/session.web.ts`).

### The speed

- **Source**: `coords.speed` (GPS Doppler, m/s) only, never derived from the distance between
  positions. Knots = m/s × 1.943844.
- **Filter** (`src/speed/filter.ts`, pure and unit tested): drop a fix with a null or negative
  speed, an accuracy above 20 m or unknown, a timestamp not after the last kept fix, an age
  above 5 s, an implied acceleration above 3 m/s² against the last kept fix, or a speed above
  70 kn.
- **Display**: the median of the last 5 kept fixes, and no speed when the last kept fix is
  older than 5 s. It is in the units chosen by the sailor (ADR 0032).
- The thresholds are starting values in `src/constants/speed-filter.ts`, to be tuned with
  real data.

### The map

- MapLibre gives the position (`UserLocation`). The session keeps its own updates. Those of
  the map stop when the user leaves the tab or the app.
- The map asks for the permission when the tab opens, only if the user never answered. After
  a refusal, it works without the position and offers to open the settings.
- The position on the map stays on the phone. It is neither stored nor sent.

## Consequences

- The app needs its own native build: background location does not work in Expo Go.
- Android shows a persistent notification and iOS the blue location indicator during a
  session, and only then. Android asks for the notifications twice at most,
  the request for Garmin included.
- The refusal of the location in one tab applies to the other.
- `expo-task-manager` adds the `fetch` iOS background mode, and `expo-location` adds the
  "Always" usage description strings to `Info.plist`, even though neither is used.
- `expo-location/next` exposes `speedAccuracy`, which could replace a part of the filter once
  it is stable.
