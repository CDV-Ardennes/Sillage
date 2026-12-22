<?php

declare(strict_types=1);

namespace App\Doctrine;

/** A `geography(Polygon, 4326)` column, read and written as a GeoJSON polygon. */
final class GeoJsonPolygonType extends GeoJsonType
{
    public const string NAME = 'geojson_polygon';

    protected const string GEOMETRY_TYPE = 'POLYGON';
}
