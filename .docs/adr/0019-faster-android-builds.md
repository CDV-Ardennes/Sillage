# 0019. Build the test app for arm64 only, with a cache

- Status: Accepted (amends 0008)
- Date: 2026-12-22

## Context

A build of the test app takes about 20 minutes on Expo, and Gradle alone takes
more than 17. It compiles seven native libraries for four processor types:
`arm64-v8a`, `armeabi-v7a`, `x86` and `x86_64`. The last two only serve emulators.
Each build starts from an empty machine.

## Decision

Both settings are in the profile `preview` of `mobile/eas.json`.

- **`arm64-v8a` only**, with `-PreactNativeArchitectures` in the `gradleCommand`.
  Recent Android phones all use it.
- **`EAS_USE_CACHE=1`**: Expo keeps the compiled C++ files (ccache) between the
  builds.

## Consequences

- The APK doesn't install on an old phone with a 32-bit system, nor on most
  emulators. To support 32-bit phones, add `armeabi-v7a` to the `gradleCommand`.
- The local builds (`npx expo run:android`) don't use this profile, and don't
  change.
- `eas.json` is part of the native fingerprint: a change of this file makes a new
  build, and testers must install the new APK.
