<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\Course;
use App\Entity\CourseDirection;
use PHPUnit\Framework\TestCase;

/**
 * Courses and points for the calculation of the times. Each line has its own x, and goes from y = -1 to y = 1. A point is
 * [seconds, x, y], and y is 0 when it is missing.
 */
abstract class CourseRunTestCase extends TestCase
{
    private const float LONGITUDE = 4.6;
    private const float LATITUDE = 49.87;
    /** In degrees. */
    private const float UNIT = 0.001;

    protected static function course(CourseDirection $direction, int ...$lines): Course
    {
        return new Course(
            'Course',
            ['type' => 'MultiLineString', 'coordinates' => array_map(self::line(...), array_values($lines))],
            $direction,
        );
    }

    /**
     * @param array{0: float|int, 1: float|int, 2?: float|int} $point
     *
     * @return array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}
     */
    protected static function fix(array $point): array
    {
        return [
            'time' => 1_766_300_000_000 + (int) round($point[0] * 1000),
            'latitude' => self::LATITUDE + (($point[2] ?? 0) * self::UNIT),
            'longitude' => self::LONGITUDE + ($point[1] * self::UNIT),
            'speed' => 5.0,
            'accuracy' => null,
        ];
    }

    /** @return list<array{float, float}> */
    private static function line(int $x): array
    {
        $longitude = self::LONGITUDE + ($x * self::UNIT);

        return [
            [$longitude, self::LATITUDE - self::UNIT],
            [$longitude, self::LATITUDE + self::UNIT],
        ];
    }
}
