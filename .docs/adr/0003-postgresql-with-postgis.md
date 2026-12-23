# 0003. PostgreSQL with PostGIS, and record areas

- Date: 2026-12-22

## Context

Sillage records GPS tracks and computes speeds, times and rankings on them, inside
record areas (#3). This needs geospatial types and functions. The mobile map reads
GeoJSON.

## Decision

### The database

- PostgreSQL 18 with PostGIS 3.7 (`postgis/postgis:18-3.7` image, in Compose and in the
  CI).
- The first migration creates the `postgis` extension when it is missing.
- The tables of the PostGIS extensions (`spatial_ref_sys`, the `topology` schema) are
  hidden from Doctrine with `schema_filter` in `config/packages/doctrine.yaml`, so that
  `doctrine:schema:validate` and `doctrine:migrations:diff` ignore them.
- The healthcheck connects over TCP (`pg_isready -h 127.0.0.1`). The image starts a
  temporary server on a Unix socket while it creates the extensions, and a socket check
  would report it ready too early.

### The spatial columns

- **Library**: `jsor/doctrine-postgis`. Its schema manager reads the geometry type and the
  SRID of a column back from the database, so `doctrine:schema:validate` works. Its
  middleware is registered in `config/services.yaml`.
- **Types**: `App\Doctrine\GeoJsonType`, with one class for each geometry (`Point`,
  `LineString`, `MultiLineString`, `Polygon`), on top of the `geography` type of the library. PostGIS converts
  the column with `ST_AsGeoJSON` and `ST_GeomFromGeoJSON`. The PHP value is the array of a
  GeoJSON geometry.
- **No spatial index.** An upload compares one session, found by its key, with a few areas and
  courses. Saving an area or a course, and the two `compute` commands, compare it with every
  session: this query will need an index when there are many.

### The record areas

- An area is a name and a polygon, `geography(Polygon, 4326)`. The admins manage them
  (ADR 0024).
- `GET /api/record_areas` and `GET /api/record_areas/{id}` are read-only. `polygon` is a
  GeoJSON geometry in a JSON-LD resource. The collection isn't a GeoJSON
  `FeatureCollection`: the mobile app builds it.
- **No pagination** on the collection: the map shows every area.
- **Data**: a migration adds the two areas of the Ardennes. In dev and test, the fixtures
  (`doctrine/doctrine-fixtures-bundle`) replace them. The outlines come from OpenStreetMap
  (ODbL), widened by 40 m and simplified.
- `justinrainbow/json-schema` (dev) checks the responses against the JSON schema of the
  resource in the functional tests.

## Consequences

- The user of the migrations must be allowed to create the extension, or find it already
  there (ADR 0016).
- Another geometry needs its own type.
- `doctrine:migrations:diff` adds `CREATE SCHEMA topology` to `down()`. Remove it: the
  schema belongs to PostGIS.
