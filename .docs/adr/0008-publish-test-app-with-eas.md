# 0008. Publish the test app with EAS

- Status: Accepted, trigger superseded by 0009, amended by 0018 and 0019
- Date: 2026-12-22

## Context

Testers need the current app on their phone without an app store and without a
development machine. Expo Go can't run it: background location needs our own
native build (ADR 0005).

## Decision

- **Expo project** `sillage` in the organization `cdv-ardennes`. The app is
  named Sillage, with the scheme `sillage`.
- **Android only** for now, as `fr.cdvardennes.sillage`. iOS needs a paid Apple
  Developer account and the registration of each iPhone.
- **Build profile `preview`** (`mobile/eas.json`): internal distribution, an APK
  installed from a link, on the update channel `preview`.
- **Over-the-air updates** with `expo-updates`. The runtime version follows the
  `fingerprint` policy: an app only receives updates made for its native code.
- **EAS Workflow** `mobile/.eas/workflows/publish-preview.yml`, on each push to
  `main` that changes `mobile/`, Markdown files excepted. It publishes an update
  when a build with the same fingerprint exists, and makes a new build
  otherwise. GitHub Actions stays the quality gate, on pull requests.

## Consequences

- An app downloads an update when it starts, and shows it at the next start.
- After a native change (dependency, config plugin, icon, Expo SDK), testers
  must install the new APK from its link. Older apps receive nothing more.
- The workflow doesn't wait for GitHub Actions: `main` must only receive changes
  that passed the checks.
- EAS keeps the Android signing key. The first build is made by hand to create
  it.
- Builds and updates count against the quotas of the Expo plan.
