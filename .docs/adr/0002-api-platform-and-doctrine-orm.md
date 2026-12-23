# 0002. API Platform, DTOs and Doctrine ORM

- Date: 2026-12-22

## Context

The mobile app needs an HTTP API. The API is a Symfony application. When an entity is
an API resource, the database schema and the API contract change together, and a new
property can be exposed by mistake.

## Decision

- **API Platform 5** (`api-platform/symfony`, `api-platform/doctrine-orm`) exposes the
  resources. The default format is JSON-LD with Hydra, and the OpenAPI documentation is
  at `/api/docs`. Every API route is under `/api`.
- **An entity is never an API resource.** `config/packages/api_platform.yaml` only maps
  `src/ApiResource`, so an `#[ApiResource]` on an entity has no effect.
- **A resource is a `final readonly` DTO** in `src/ApiResource`. `stateOptions` links it
  to its entity, and `#[Map]` of `symfony/object-mapper` maps the one to the other. The
  providers and processors of Doctrine do the rest. A custom one, in `src/State`, is only
  needed when the mapping isn't enough.
- **One DTO serves one operation**: each class declares a single operation, with the
  fields of this operation only. The DTOs of a same resource share their `shortName`,
  which gives the `@type`.
- A collection sets `itemUriTemplate`, because its members get their `@id` from the `Get`
  operation of another class.
- **Doctrine ORM 3** persists the data. Entities are in `src/Entity`, the repositories in
  `src/Repository`. The identifiers are UUIDs (`symfony/uid`).
- **Doctrine Migrations** change the schema. They are in `src/Migrations` (namespace
  `App\Migrations`) and are generated with `bin/console doctrine:migrations:diff`.
- Resources are stateless (`stateless: true`). CORS is handled by `nelmio/cors-bundle`
  with `CORS_ALLOW_ORIGIN`.

## Consequences

- Endpoints are declared with API Platform attributes, not with controllers. A controller
  needs a reason.
- Two operations with the same fields have two similar classes. They can change
  separately.
- Serialization groups aren't needed: every property of a DTO is exposed.
- Every schema change comes with a migration and an update of `.docs/mpd.mermaid`.
