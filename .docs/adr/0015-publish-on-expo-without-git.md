# 0015. Publish on Expo without git, and wait for the result

- Status: Accepted
- Date: 2026-12-22

## Context

The job `mobile-publish` (ADR 0009) uploads the project with its git data. EAS
starts the workflow, then the build fails on Expo:

> "gitCommitHash" length must be 40 characters long

This repository uses the SHA-256 object format: its commit hashes have 64
characters. The job only started the workflow, so GitHub showed a success, and
the next run found no change left to publish.

## Decision

This amends ADR 0009.

- **`EAS_NO_VCS=1`** in the job: the upload contains no git data, so EAS has no
  commit hash to check. The jobs `build_android` and `update_android` of the EAS
  workflow set it too, because they run EAS CLI again on the uploaded project:
  without it, the build asks to run `git init` and fails.
- **`update_android` is a custom job** that runs `eas update`. With
  `EAS_NO_VCS`, a job of the type `update` publishes the update, then fails with
  "Failed to upload outputs"
  ([expo/eas-cli#4678](https://github.com/expo/eas-cli/issues/4678), closed
  without an answer).
- **`--wait`**: the job lasts until the EAS workflow ends, and fails when the
  build or the update fails on Expo.

## Consequences

- A publication that fails on Expo makes the CI run fail. The next push to `main`
  publishes the change again, because the job compares with the last successful
  run.
- Expo doesn't show the commit of a build. The message of an update still starts
  with the short hash.
- Without git, EAS CLI uploads every file of `mobile/` that `mobile/.gitignore`
  doesn't exclude, committed or not. This only matters for a run started from a
  development machine.
- The version of EAS CLI is now written twice: in `ci.yml` and in
  `publish-preview.yml`. Update them together.
- The job lasts as long as the build on Expo.
