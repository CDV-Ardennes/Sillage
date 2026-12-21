# 0003. PostgreSQL with PostGIS

- Status: Accepted
- Date: 2026-12-21

## Context

Sillage records GPS tracks and computes speeds, distances and rankings on
them. These computations need geospatial types, functions and indexes.

## Decision

- The database is PostgreSQL 18 with PostGIS 3.7 (`postgis/postgis:18-3.7`
  image, in Compose and in the CI).
- The first migration creates the `postgis` extension, so any database built by
  the migrations has it (`app`, `app_test`, production).
- The tables of the PostGIS extensions (`spatial_ref_sys`, the `topology`
  schema) are hidden from Doctrine with `schema_filter` in
  `config/packages/doctrine.yaml`, so that `doctrine:schema:validate` and
  `doctrine:migrations:diff` ignore them.
- The database healthcheck connects over TCP (`pg_isready -h 127.0.0.1`). The
  image starts a temporary server on a Unix socket while it creates the
  extensions, and a socket check would report it ready too early.

## Consequences

- The database user of the migrations must be allowed to create the extension.
- Mapping geometry and geography columns in Doctrine needs a DBAL type library.
  Its choice is left to the first entity that stores a position or a track.
