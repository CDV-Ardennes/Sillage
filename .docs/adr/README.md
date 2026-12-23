# Architecture Decision Records

Each file records one decision: its context, the decision, and its consequences.
An accepted ADR is not edited. To change a decision, write a new ADR that
supersedes the old one, and set the status of the old one to
`Superseded by NNNN`.

## Index

| #    | Title                                                                    | Status   |
|------|--------------------------------------------------------------------------|----------|
| 0001 | [API environment: Docker Compose and Makefile](0001-api-docker-compose-and-makefile.md) | Accepted |
| 0002 | [API Platform and Doctrine ORM](0002-api-platform-and-doctrine-orm.md)   | Accepted |
| 0003 | [PostgreSQL with PostGIS](0003-postgresql-with-postgis.md)               | Accepted |
| 0004 | [French as the reference UI language](0004-french-as-reference-ui-language.md) | Accepted, amended by 0030 |
| 0005 | [Mobile location tracking for speed sessions](0005-mobile-location-tracking.md) | Accepted, persistence superseded by 0020 |
| 0006 | [Mobile visual identity](0006-mobile-visual-identity.md) | Accepted, amended by 0029 |
| 0007 | [Best average speed over reference distances](0007-best-average-speed.md) | Accepted, life of the bests superseded by 0020 |
| 0008 | [Publish the test app with EAS](0008-publish-test-app-with-eas.md) | Accepted, trigger superseded by 0009, amended by 0018 and 0019 |
| 0009 | [Start publishing from GitHub Actions](0009-start-publishing-from-github-actions.md) | Accepted, amended by 0015 |
| 0010 | [Record areas: PostGIS type and GeoJSON](0010-record-areas-geojson.md) | Accepted, public access superseded by 0014, production data by 0016, amended by 0024 |
| 0011 | [Mobile map: MapLibre and OpenFreeMap](0011-mobile-map.md) | Accepted |
| 0012 | [Location on the map](0012-location-on-the-map.md) (amends 0005) | Accepted |
| 0013 | [API resources as DTOs](0013-api-resources-as-dtos.md) (amends 0002) | Accepted |
| 0014 | [Authentication with Coupée](0014-authentication-with-coupee.md) (amends 0010) | Accepted, amended by 0024, 0026 and 0029 |
| 0015 | [Publish on Expo without git, and wait for the result](0015-publish-on-expo-without-git.md) (amends 0009) | Accepted |
| 0016 | [Deployment on Kubernetes with Helm](0016-deployment-on-kubernetes.md) (amends 0010) | Accepted, backups suspended by 0017, amended by 0028 |
| 0017 | [No database backup for now](0017-no-database-backup-for-now.md) (amends 0016) | Accepted, amended by 0021 |
| 0018 | [Keep the APK of the test app in a GitHub release](0018-test-app-on-github-releases.md) (amends 0008) | Accepted |
| 0019 | [Build the test app for arm64 only, with a cache](0019-faster-android-builds.md) (amends 0008) | Accepted |
| 0020 | [Sessions stored on the phone](0020-sessions-stored-on-the-phone.md) (amends 0005, 0007) | Accepted, amended by 0021, 0027 and 0031 |
| 0021 | [Sessions sent to the API](0021-sessions-sent-to-the-api.md) (amends 0017, 0020) | Accepted, amended by 0023, 0025, 0027, 0028 and 0031 |
| 0022 | [Track storage on the API](0022-track-storage-on-the-api.md) | Accepted, amended by 0023 |
| 0023 | [Rankings](0023-rankings.md) (amends 0021, 0022) | Accepted, amended by 0024, 0025 and 0029 |
| 0024 | [Admin](0024-admin.md) (amends 0010, 0014, 0023) | Accepted, access superseded by 0026, amended by 0029 |
| 0025 | [Courses timed between two lines](0025-courses.md) (amends 0021, 0023) | Accepted, amended by 0029 |
| 0026 | [Admins by email](0026-admins-by-email.md) (amends 0014, 0024) | Accepted |
| 0027 | [Import of FIT files](0027-import-of-fit-files.md) (amends 0020, 0021) | Accepted, amended by 0028 |
| 0028 | [Import from Garmin](0028-import-from-garmin.md) (amends 0016, 0021, 0027) | Accepted, amended by 0031 |
| 0029 | [Clubs](0029-clubs.md) (amends 0006, 0014, 0023, 0024, 0025) | Accepted |
| 0030 | [Public legal pages](0030-legal-pages.md) (amends 0004) | Accepted |
| 0031 | [Deletion of a session](0031-deletion-of-a-session.md) (amends 0020, 0021, 0028) | Accepted |

## Format

File name: `NNNN-kebab-case-title.md`, numbered in sequence. Add the new ADR to
the index above.

```markdown
# NNNN. Title

- Status: Proposed | Accepted | Deprecated | Superseded by NNNN
- Date: YYYY-MM-DD

## Context

## Decision

## Consequences
```
