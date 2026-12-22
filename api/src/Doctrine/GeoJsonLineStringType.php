<?php

declare(strict_types=1);

namespace App\Doctrine;

/** A `geography(LineString, 4326)` column, read and written as a GeoJSON line. */
final class GeoJsonLineStringType extends GeoJsonType
{
    public const string NAME = 'geojson_line_string';

    protected const string GEOMETRY_TYPE = 'LINESTRING';
}
