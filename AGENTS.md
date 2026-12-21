# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project

**Sillage**: sailing speed measurement app with GPS speed sessions, rankings, challenges and cups.

Monorepo layout. Each app has its own agent file with its stack, commands and quality tools. Read it before working in that app:

| Path | What | Agent file | Quality gate |
| --- | --- | --- | --- |
| `api/` | Symfony 8.2 backend, API Platform planned | [`api/AGENTS.md`](api/AGENTS.md) | `composer check` (Mago fmt/lint/analyze + Symfony linters + PHPUnit) |
| `mobile/` | Expo SDK 58 / React Native app, TypeScript | [`mobile/AGENTS.md`](mobile/AGENTS.md) | `npm run check` (Prettier + ESLint expo + tsc + Jest) |
| `.docs/` | ADRs and data model | n/a | n/a |

Root license is AGPL-3.0.

CI: `.github/workflows/ci.yml` runs on pushes to `main` and on pull requests, with separate jobs per app: `api-quality`, `api-tests`, `mobile-quality`, `mobile-tests`. Keep the CI steps and the local quality gates in sync.

## Rules shared by all apps

- Run the quality gate of every app you changed before declaring a task done. It must pass with zero issues.
- Fix the code, don't silence the tools. Relaxing a tool's config project-wide needs an ADR.
- The API is the contract between the two apps: a change to an API resource needs a check of the mobile code that uses it, and the reverse.

## Documentation

### Architecture Decision Records: `.docs/adr/`

- Read existing ADRs before making architectural choices; follow accepted decisions, don't silently contradict them.
- Record any significant decision (new dependency, data model shape, auth, sync strategy, API contract, infra…) as a new ADR.
- File naming: `NNNN-kebab-case-title.md`, numbered sequentially (`0001-…`).
- Sections: Title, Status (Proposed / Accepted / Deprecated / Superseded by NNNN), Date, Context, Decision, Consequences.
- Never rewrite an accepted ADR's decision. Supersede it with a new one and update the old one's status.

### Data model: `.docs/mpd.mermaid`

- Physical data model (MPD) as a Mermaid `erDiagram`: tables, columns with types, PK/FK/UK markers, relationships with cardinalities.
- Keep it in sync: any change to persisted data (Doctrine entities, migrations) must update this file in the same change.
