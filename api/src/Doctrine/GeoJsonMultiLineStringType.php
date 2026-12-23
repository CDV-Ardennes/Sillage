<?php

declare(strict_types=1);

namespace App\Doctrine;

/** A `geography(MultiLineString, 4326)` column, read and written as a GeoJSON collection of lines, which keeps their order. */
final class GeoJsonMultiLineStringType extends GeoJsonType
{
    public const string NAME = 'geojson_multi_line_string';

    protected const string GEOMETRY_TYPE = 'MULTILINESTRING';
}
