# 0009. Start publishing from GitHub Actions

- Status: Accepted, amended by 0015
- Date: 2026-12-22

## Context

ADR 0008 lets Expo start the EAS workflow on each push to `main`, through its
GitHub connection. With the repository connected and the base directory set,
the Expo dashboard finds no workflow file on `main`, and a push only gets the
commit status "Failed to create workflow run. Something went wrong." The probable
cause, not confirmed by Expo, is the SHA-256 object format of this repository:
its commit hashes have 64 characters, and EAS CLI only accepts 40. A GitHub
repository can't change its object format.

That trigger also published without waiting for the checks.

## Decision

This replaces the trigger of ADR 0008. The rest of ADR 0008 stands.

- **The job `mobile-publish`** of `.github/workflows/ci.yml` starts the EAS
  workflow on pushes to `main`, after `mobile-quality` and `mobile-tests` pass.
- **`eas workflow:run` without `--ref`** uploads the project from the runner, so
  Expo doesn't read the repository. `publish-preview.yml` has no `push` trigger.
- **Only when the app changed**, Markdown files excepted, since the last
  successful run on `main`. A cancelled or failed run doesn't hide a change.
- **`EXPO_TOKEN`**, a GitHub Actions secret: the access token of a robot user of
  the Expo organization `cdv-ardennes`, with the Developer role. The job fails
  without it.
- **EAS CLI has a fixed version** in the job, because it receives the token.

## Consequences

- Nothing is published when the mobile checks fail.
- The job only starts the EAS workflow. A build or an update that fails later
  shows on Expo, not on GitHub.
- The EAS CLI version is updated by hand.
- The GitHub connection of the Expo project isn't needed, and must be removed:
  it adds a failed status to the commits.
