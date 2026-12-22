# 0018. Keep the APK of the test app in a GitHub release

- Status: Accepted (amends 0008)
- Date: 2026-12-22

## Context

Testers install the test app from the link of its build on Expo (ADR 0008). Expo
deletes an APK 14 days after its build, but the app only needs a new build when
its native code changes. Between the two, new testers have nothing to install.

## Decision

- **The GitHub release `preview`** holds the current APK. It is a pre-release, and
  its link never changes:
  https://github.com/CDV-Ardennes/Sillage/releases/download/preview/sillage.apk
- **The job `mobile-release`** runs after `mobile-publish`, which gives it the build
  that Expo made or updated. The script `.github/scripts/release-test-app.sh`
  replaces the APK when the build is a new one. The notes of the release, in
  French, hold the id of the build.
- **A separate job**, because its token can write to the repository: it runs no npm
  package and doesn't receive `EXPO_TOKEN`.

An artifact of GitHub Actions was the other option. It needs a GitHub account,
changes its link on each run, and lasts 90 days at most.

## Consequences

- Anyone can download the app. The API still asks for a Coupée account.
- The release holds one APK, without history. Its tag stays on the commit of the
  first release: the notes give the commit of the APK.
- An APK contains the code of its build. The app downloads the last update at its
  first launch, and uses it from the next one.
- When Expo has deleted the APK of a build that the release doesn't have, the job
  fails. Start a new build on Expo.
