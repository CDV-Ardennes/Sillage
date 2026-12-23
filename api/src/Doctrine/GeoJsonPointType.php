<?php

declare(strict_types=1);

namespace App\Doctrine;

/** A `geography(Point, 4326)` column, read and written as a GeoJSON point. */
final class GeoJsonPointType extends GeoJsonType
{
    public const string NAME = 'geojson_point';

    protected const string GEOMETRY_TYPE = 'POINT';
}
