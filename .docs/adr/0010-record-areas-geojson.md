# 0010. Record areas: PostGIS type and GeoJSON

- Status: Accepted, public access superseded by 0014, production data by 0016, amended by 0024
- Date: 2026-12-22

## Context

A record area is a polygon inside which the runs will be ranked (issue #3). It
is the first entity with a spatial column. ADR 0003 left the choice of the
Doctrine type library to it. The mobile map reads GeoJSON.

## Decision

- **Library**: `jsor/doctrine-postgis`. It supports PostGIS only, and its schema
  manager reads the geometry type and the SRID of a column back from the
  database, so `doctrine:schema:validate` works. Its middleware is registered in
  `config/services.yaml`.
- **Type**: `App\Doctrine\GeoJsonPolygonType` (`geojson_polygon`), on top of the
  `geography` type of the library. The column is `geography(Polygon, 4326)`.
  PostGIS converts it, with `ST_AsGeoJSON` and `ST_GeomFromGeoJSON`. The PHP
  value is the array of a GeoJSON polygon.
- **Resource**: `GET /api/record_areas` and `GET /api/record_areas/{id}`, public
  and read-only. `polygon` is a GeoJSON geometry in a JSON-LD resource. The
  collection isn't a GeoJSON `FeatureCollection`: the mobile app builds it.
- **No pagination** on the collection: the map shows every area.
- **Identifier**: UUID v7 (`symfony/uid`), as planned for the users and the
  speed sessions (#4, #8).
- **Data**: Doctrine fixtures (`doctrine/doctrine-fixtures-bundle`), loaded by
  `composer reset` and `composer reset-test`. The outlines come from
  OpenStreetMap (ODbL), widened by 40 m and simplified.
- `justinrainbow/json-schema` (dev) checks the responses against the JSON schema
  of the resource in the functional tests.

## Consequences

- Production has no area until the back-office exists: the fixtures bundle is
  only installed in dev and test.
- Another geometry (a track, a point) needs its own type.
- There is no spatial index. The first spatial query will bring it.
- `doctrine:migrations:diff` adds `CREATE SCHEMA topology` to `down()`. Remove it:
  the schema belongs to PostGIS.
