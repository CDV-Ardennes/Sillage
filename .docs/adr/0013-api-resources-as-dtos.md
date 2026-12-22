# 0013. API resources as DTOs

- Status: Accepted
- Date: 2026-12-22

## Context

ADR 0002 allows an entity to be an API resource. The database schema and the
API contract then change together, and a new property can be exposed by mistake.

## Decision

This ADR amends ADR 0002. The rest of ADR 0002 still applies.

- An entity is never an API resource. `config/packages/api_platform.yaml` only
  maps `src/ApiResource`, so an `#[ApiResource]` on an entity has no effect.
- A resource is a `final readonly` DTO in `src/ApiResource`. `stateOptions`
  links it to its entity, and `#[Map]` of `symfony/object-mapper` maps the one
  to the other. The providers and processors of Doctrine do the rest.
- One DTO serves one operation: each class declares a single operation, with
  the fields of this operation only. The DTOs of a same resource share their
  `shortName`, which gives the `@type`.
- A collection sets `itemUriTemplate`, because its members get their `@id` from
  the `Get` operation of another class.

## Consequences

- Two operations with the same fields have two similar classes. They can change
  separately.
- Serialization groups aren't needed: every property of a DTO is exposed.
- A custom state provider or processor is only needed when the mapping isn't
  enough.
