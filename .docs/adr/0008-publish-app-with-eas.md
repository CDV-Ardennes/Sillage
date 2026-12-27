# 0008. Publish the app with EAS

- Date: 2026-12-27

## Context

Testers need the current app on their phone without an app store and without a development
machine. The sailors need it on Google Play. Expo Go can't run it: background location needs our own native build (ADR 0005).

This repository uses the SHA-256 object format of git: its commit hashes have 64 characters,
and EAS CLI only accepts 40. A GitHub repository can't change its object format. The GitHub
connection of Expo doesn't work on this repository either, probably for the same reason (Expo hasn't
confirmed it).

## Decision

### The app

- **Expo project** `sillage` in the organization `cdv-ardennes`.
- **Android only** for now, as `fr.cdvardennes.sillage`. iOS needs a paid Apple Developer
  account and the registration of each iPhone.
- **Build profile `preview`** (`mobile/eas.json`): internal distribution, an APK, on the update
  channel `preview`.
- **`arm64-v8a` only**, with `-PreactNativeArchitectures` in the `gradleCommand`. Recent Android
  phones all use it. The APK is three times smaller, and the build takes 13 to 14 minutes instead
  of 19. `EAS_USE_CACHE=1` keeps the compiled C++ files between the builds.
- **Over-the-air updates** with `expo-updates`. The runtime version follows the `fingerprint`
  policy: an app only receives updates made for its native code.

### The publication of the test app

- **The job `mobile-publish`** of `.github/workflows/ci.yml` starts the EAS workflow
  `mobile/.eas/workflows/publish-preview.yml` on pushes to `main`, after `mobile-quality` and
  `mobile-tests` pass. The workflow publishes an update when a build with the same fingerprint
  exists, and makes a new build otherwise.
- **Only when the app changed**, Markdown files excepted, since the last successful run on
  `main`. A cancelled or failed run doesn't hide a change.
- **Without git**: `eas workflow:run` without `--ref` uploads the project from the runner, and
  `EAS_NO_VCS=1` leaves the git data out. The jobs `build_android` and `update_android` of the EAS
  workflow set it too, because they run EAS CLI again on the uploaded project.
- **`update_android` is a custom job** that runs `eas update`. With `EAS_NO_VCS`, a job of the type
  `update` publishes the update, then fails
  ([expo/eas-cli#4678](https://github.com/expo/eas-cli/issues/4678)).
- **`--wait`**: the job lasts until the EAS workflow ends, and fails when the build or the update
  fails on Expo. The next push to `main` publishes the change again.
- **`EXPO_TOKEN`**, a GitHub Actions secret: the access token of a robot user of the Expo
  organization, with the Developer role. The job fails without it.

### The download of the test app

- Expo deletes an APK 14 days after its build. **The GitHub release `preview`** holds the current
  one. It is a pre-release, and its link never changes:
  https://github.com/CDV-Ardennes/Sillage/releases/download/preview/sillage.apk
- **The job `mobile-release`** runs after `mobile-publish`. The script
  `.github/scripts/release-test-app.sh` replaces the APK when the build is a new one. The notes of
  the release, in French, hold the id of the build.
- **A separate job**, because its token can write to the repository: it runs no npm package and
  doesn't receive `EXPO_TOKEN`.

### The release on Google Play

- **A tag `<version>` on a commit of `main`**, such as `1.2.3` without a `v`, starts
  `.github/workflows/release.yml`. A release is a choice, so a merge doesn't make one. The workflow
  refuses a commit that isn't on `main`, then runs `npm run check`.
- **The tag gives the version of the app.** The workflow writes it in `mobile/app.json` before the
  build, and doesn't commit it. The version in the repository is only the one of the test app.
- **Build profile `production`**: an AAB for all the processors, on the update channel
  `production`, with the EAS environment `production`. `autoIncrement` raises the version code, which
  Expo keeps.
- **The AAB goes in a GitHub release** with the name of the tag, because Expo deletes its files. As
  for the test app, the job that writes to the repository runs no npm package.
- **`eas submit` sends it to the internal testing track.** A person promotes it to the other
  tracks in Play Console.
- **The key of the Google service account is on Expo**, not in GitHub.

## Consequences

- An app downloads an update when it starts, and shows it at the next start.
- After a native change (dependency, config plugin, icon, Expo SDK), testers must install the new
  APK. Older apps receive nothing more.
- Anyone can download the app. The API still asks for a Coupée account.
- The APK doesn't install on an old phone with a 32-bit system, nor on most emulators. To support
  32-bit phones, add `armeabi-v7a` to the `gradleCommand`.
- `eas.json` isn't part of the native fingerprint: a change of this file doesn't make a new build.
  To apply it at once, start a build by hand. The next run of `mobile-publish` then puts its APK in
  the GitHub release.
- When Expo has deleted the APK of a build that the release doesn't have, `mobile-release` fails.
  Start a new build on Expo.
- The version of EAS CLI is fixed, because it receives the token. It is written in `ci.yml`,
  `release.yml` and `publish-preview.yml`: update them together, by hand.
- Expo doesn't show the commit of a build. The message of an update starts with the short hash. The
  release has one APK, without history, and its tag stays on the commit of the first release: its
  notes give the commit of the APK.
- For a run started from a development machine, EAS CLI uploads every file of `mobile/` that
  `mobile/.gitignore` doesn't exclude, committed or not.
- The GitHub connection of the Expo project isn't used, and must stay removed: it adds a failed
  status to the commits.
- EAS keeps the Android signing key. Builds and updates count against the quotas of the Expo plan.
- To make a release, push the tag: `git tag 1.2.3 origin/main && git push origin 1.2.3`. When a job
  fails, run the failed jobs again: a full run makes another build, with another version code.
- The app of Google Play receives no over-the-air update: nothing publishes on the channel
  `production`. Each change needs a release.
- Google signs the app of Google Play with its own key. It can't replace the test app: a tester must
  uninstall the test app first, which deletes the sessions of the phone.
