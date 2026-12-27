# Architecture Decision Records

Each file is a snapshot of one choice as it stands today: its context, the
decision, and its consequences. When the choice changes, edit its file: git has
the history. `AGENTS.md`, at the root, has the rules.

## Index

| #    | Title |
|------|-------|
| 0001 | [API environment: Docker Compose and Makefile](0001-api-docker-compose-and-makefile.md) |
| 0002 | [API Platform, DTOs and Doctrine ORM](0002-api-platform-and-doctrine-orm.md) |
| 0003 | [PostgreSQL with PostGIS, and record areas](0003-postgresql-with-postgis.md) |
| 0004 | [French as the reference UI language](0004-french-as-reference-ui-language.md) |
| 0005 | [Use of the location: speed session and map](0005-mobile-location-tracking.md) |
| 0006 | [Mobile visual identity](0006-mobile-visual-identity.md) |
| 0007 | [Best average speed over reference distances](0007-best-average-speed.md) |
| 0008 | [Publish the app with EAS](0008-publish-app-with-eas.md) |
| 0011 | [Mobile map: MapLibre and OpenFreeMap](0011-mobile-map.md) |
| 0014 | [Authentication with Coupée](0014-authentication-with-coupee.md) |
| 0016 | [Deployment on Kubernetes with Helm](0016-deployment-on-kubernetes.md) |
| 0020 | [Life of a session: phone, API, deletion](0020-life-of-a-session.md) |
| 0023 | [Rankings](0023-rankings.md) |
| 0024 | [Admin](0024-admin.md) |
| 0025 | [Courses timed between lines](0025-courses.md) |
| 0027 | [Import of FIT files](0027-import-of-fit-files.md) |
| 0028 | [Import from Garmin](0028-import-from-garmin.md) |
| 0029 | [Clubs](0029-clubs.md) |
| 0030 | [Public pages: landing page, contact form, legal pages](0030-public-pages.md) |
| 0032 | [Display units](0032-display-units.md) |
| 0033 | [Push notifications](0033-push-notifications.md) |

The missing numbers, up to 0031, are records merged into the others. The next new one
is 0034.

## Format

File name: `NNNN-kebab-case-title.md`, numbered in sequence. A number is never
reused. Add the new ADR to the index above.

```markdown
# NNNN. Title

- Date: YYYY-MM-DD, of the last change of the decision

## Context

## Decision

## Consequences
```
