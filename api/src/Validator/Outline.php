<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Constraint;

/** The outline of a record area: a GeoJSON polygon without a hole, whose sides don't cross. */
#[\Attribute(\Attribute::TARGET_PROPERTY)]
final class Outline extends Constraint
{
    public const string HOLE_ERROR = '0f4c2c8e-7f5c-4d0e-9a63-2f1f0f5b8a12';
    public const string OPEN_ERROR = '9b7d3a66-3c0f-4d59-b1c1-7f0b3f6d2e13';
    public const string OUT_OF_RANGE_ERROR = 'c2a9d3f4-2b1e-4e8a-8f7d-5d9c0a7b4c14';
    public const string CROSSING_ERROR = 'e81b5c07-6d4a-4c2f-a0b9-1c3e5f7a9d15';

    public const string HOLE_MESSAGE = 'The outline must be a single line, without a hole.';
    public const string OPEN_MESSAGE = 'The outline must have at least 3 points, and end at its first point.';
    public const string OUT_OF_RANGE_MESSAGE = 'A point of the outline is not on the globe.';
    public const string CROSSING_MESSAGE = 'The sides of the outline must not cross or touch each other.';

    protected const array ERROR_NAMES = [
        self::HOLE_ERROR => 'HOLE_ERROR',
        self::OPEN_ERROR => 'OPEN_ERROR',
        self::OUT_OF_RANGE_ERROR => 'OUT_OF_RANGE_ERROR',
        self::CROSSING_ERROR => 'CROSSING_ERROR',
    ];
}
