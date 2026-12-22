# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project

**Sillage**: sailing speed measurement app with GPS speed sessions, rankings, challenges and cups.

Monorepo layout. Each app has its own agent file with its stack, commands and quality tools. Read it before working in that app:

| Path | What | Agent file | Quality gate |
| --- | --- | --- | --- |
| `api/` | Symfony 8.2 + API Platform 5 + PostGIS, and the admin (EasyAdmin), in Docker Compose | [`api/AGENTS.md`](api/AGENTS.md) | `make qa` (Mago fmt/lint/analyze + Symfony linters + PHPUnit + Doctrine mapping) |
| `mobile/` | Expo SDK 58 / React Native app, TypeScript | [`mobile/AGENTS.md`](mobile/AGENTS.md) | `npm run check` (Prettier + ESLint expo + tsc + Jest) |
| `.docs/` | ADRs and data model | n/a | n/a |

Root license is AGPL-3.0.

CI: `.github/workflows/ci.yml` runs on pushes to `main` and on pull requests, with separate jobs per app: `api-quality`, `api-tests`, `api-docker`, `api-helm`, `mobile-quality`, `mobile-tests`. **A merge on `main` goes to production**: `api-deploy` deploys the API on Kubernetes (ADR 0016), and `mobile-publish` publishes the Android test app on Expo (ADR 0009, 0015), each one only when its app changed. `mobile-release` then keeps its APK in the GitHub release `preview` (ADR 0018). Keep the CI steps and the local quality gates in sync.

## Rules shared by all apps

- Run the quality gate of every app you changed before declaring a task done. It must pass with zero issues.
- Fix the code, don't silence the tools. Relaxing a tool's config project-wide needs an ADR.
- The UI is in French, the reference and only language (ADR 0004). Every text a user reads goes through a translation key, never a literal. Code, comments, commit messages and docs stay in English.
- The API is the contract between the two apps: a change to an API resource needs a check of the mobile code that uses it, and the reverse.

## Documentation

### Architecture Decision Records: `.docs/adr/`

- Read existing ADRs before making architectural choices; follow accepted decisions, don't silently contradict them.
- Record any significant decision (new dependency, data model shape, auth, sync strategy, API contract, infra…) as a new ADR.
- `.docs/adr/README.md` indexes the ADRs and gives their format. Add every new ADR to the index.
- Never rewrite an accepted ADR's decision. Supersede it with a new one and update the old one's status.

### Data model: `.docs/mpd.mermaid`

- Physical data model (MPD) as a Mermaid `erDiagram`: tables, columns with types, PK/FK/UK markers, relationships with cardinalities.
- Keep it in sync: any change to persisted data (Doctrine entities, migrations) must update this file in the same change.
- `.docs/mpd-mobile.mermaid` is the same for the SQLite database of the phone (ADR 0020), in sync with `mobile/src/sessions/database.ts`.
