<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Constraint;

/** The lines of a course, in a GeoJSON MultiLineString: two points each, and no line crosses another one. */
#[\Attribute(\Attribute::TARGET_PROPERTY)]
final class CourseLines extends Constraint
{
    public const string POINTS_ERROR = '3d5b1f0a-52c7-4f2b-8a0e-6b9d1c7e4f21';
    public const string OUT_OF_RANGE_ERROR = '7a1c9e42-0f63-4b8d-9c15-2e8f6a3b5d22';
    public const string CROSSING_ERROR = 'b48e2d17-9a3f-4c60-8e71-5f0d7b2c6a23';

    public const string COUNT_ERROR = 'e90c4b7d-3f1a-4d25-b6c8-1a7f2e5d9b24';

    public const int MAX_INTERMEDIATE_LINES = 10;

    public const string POINTS_MESSAGE = 'Each line must have two different points.';
    public const string OUT_OF_RANGE_MESSAGE = 'A point of a line is not on the globe.';
    public const string CROSSING_MESSAGE = 'The lines of a course must not cross or touch each other.';
    public const string COUNT_MESSAGE = 'A course has at most 10 intermediate lines.';

    protected const array ERROR_NAMES = [
        self::POINTS_ERROR => 'POINTS_ERROR',
        self::OUT_OF_RANGE_ERROR => 'OUT_OF_RANGE_ERROR',
        self::CROSSING_ERROR => 'CROSSING_ERROR',
        self::COUNT_ERROR => 'COUNT_ERROR',
    ];
}
