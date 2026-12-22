# 0005. Mobile location tracking for speed sessions

- Status: Accepted, persistence superseded by 0020
- Date: 2026-12-21

## Context

The mobile app measures the sailor's speed over ground during a session that
the user starts and stops (issue #1). The measurement must keep running with
the screen locked or the app in the background, but location must not be used
outside a session, and the app must not ask for the "Always" location
permission. Killing the app ends the session.

## Decision

- **Dependencies**: `expo-location` and `expo-task-manager` (Expo SDK 58
  modules, installed with `npx expo install`). Background location needs a
  development build; it does not work in Expo Go.
- **Updates**: `Location.startLocationUpdatesAsync` with a task defined by
  `TaskManager.defineTask` at module top level (`src/speed/session.ts`,
  imported from the root layout). `watchPositionAsync` stops in the background
  and is not used. Options: `BestForNavigation` accuracy, 1 s interval, no
  distance filter, `OtherNavigation` activity, no automatic pause, iOS
  background indicator, Android foreground service with a notification and
  `killServiceOnDestroy`.
- **Permission: "While in use" only.** Only `requestForegroundPermissionsAsync`
  is called. No `ACCESS_BACKGROUND_LOCATION`, no
  `requestBackgroundPermissionsAsync`. This works because the session is
  started by the user from the foreground. In `expo-location` 58.0.x,
  `startLocationUpdatesAsync` checks only the foreground permission when a
  `foregroundService` is set on Android, and always on iOS.
- **Notification permission (Android 13+)**: the foreground service
  notification shows in the drawer only once the user grants
  `POST_NOTIFICATIONS`. Starting a session asks for it with React Native's
  `PermissionsAndroid`, after the location permission and before the updates
  start (no extra dependency; the config plugin already declares it in the
  manifest). A refusal does not stop the session: tracking works without the
  notification.
- **Config plugin** (`app.json`): `isIosBackgroundLocationEnabled: true`
  (`location` background mode), `isAndroidForegroundServiceEnabled: true`
  (`FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`),
  `isAndroidBackgroundLocationEnabled: false`, French
  `locationWhenInUsePermission`.
- **No restart after a kill**: the task manager persists started location
  updates and restores them when the app launches again. The session lives
  only in memory, so a fresh JS runtime has none. At load, the session module
  stops any started updates, and the task stops the updates when it runs
  without a session.
- **Speed source**: `coords.speed` (GPS Doppler, m/s) only, never derived from
  the distance between positions. Knots = m/s × 1.943844.
- **Filtering** (`src/speed/filter.ts`, pure and unit tested): drop a fix with
  a null or negative speed, an accuracy above 20 m or unknown, a timestamp not
  after the last kept fix, an age above 5 s, an implied acceleration above
  3 m/s² against the last kept fix, or a speed above 70 kn. Then display the
  median of the last 5 kept fixes. The display shows no speed when the last
  kept fix is older than 5 s. Thresholds are starting values in
  `src/constants/speed-filter.ts`, to be tuned with real data.
- **Texts** (ADR 0004): the screen texts and the foreground service
  notification come from `fr.json` (`speed.*`); the speed is formatted with
  `Intl`. The location permission text is native configuration, so it is
  written in French in `app.json`.
- **No persistence**: nothing is kept after Stop.
- **Web**: no measurement (`src/speed/session.web.ts`); the screen says that
  the measurement needs the mobile app.

## Consequences

- Android shows a persistent notification and iOS the blue location indicator
  during a session, and only then.
- On Android 13+, a user who refuses the notification permission tracks
  without the notification in the drawer. Android does not show the prompt
  again after two refusals.
- `expo-task-manager` adds the `fetch` iOS background mode, and
  `expo-location` adds the "Always" usage description strings to
  `Info.plist`, even though neither is used.
- Track storage, per boat type speed limits (#5) and API sync will build on
  this session module.
- `expo-location/next` exposes `speedAccuracy`; switching to it once it is
  stable would replace part of the filtering heuristics. That will need a new
  ADR.
