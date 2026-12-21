# 0002. API Platform and Doctrine ORM

- Status: Accepted
- Date: 2026-12-21

## Context

The mobile app needs an HTTP API for the speed sessions, the rankings, the
challenges and the cups. The API is a Symfony application.

## Decision

- API Platform 5 (`api-platform/symfony`, `api-platform/doctrine-orm`) exposes
  the resources. The default format is JSON-LD with Hydra, and the OpenAPI
  documentation is at `/api/docs`. Every API route is under `/api`.
- Doctrine ORM 3 persists the data. Entities are in `src/Entity`, the
  repositories in `src/Repository`. A resource that is not an entity goes in
  `src/ApiResource`, with a state provider and a state processor.
- Doctrine Migrations change the schema. Migrations are in `src/Migrations`
  (namespace `App\Migrations`) and are generated with
  `bin/console doctrine:migrations:diff`.
- Resources are stateless (`stateless: true`). CORS is handled by
  `nelmio/cors-bundle` with `CORS_ALLOW_ORIGIN`.

## Consequences

- Endpoints are declared with API Platform attributes, not with controllers.
  A controller needs a reason.
- Every schema change comes with a migration and an update of
  `.docs/mpd.mermaid`.
- The authentication of the mobile app is not decided yet. It needs its own
  ADR before the first protected resource.
