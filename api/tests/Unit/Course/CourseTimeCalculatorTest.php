<?php

declare(strict_types=1);

namespace App\Tests\Unit\Course;

use App\Course\CourseTime;
use App\Course\CourseTimeCalculator;
use App\Course\Crossing;
use App\Course\Line;
use App\Entity\Course;
use App\Entity\CourseDirection;
use App\Entity\SailedDirection;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * The start line is at x = 0 and the finish line at x = 10, both from y = -1 to y = 1. A point is
 * [seconds, x, y], and y is 0 when it is missing.
 */
#[CoversClass(CourseTimeCalculator::class)]
#[CoversClass(CourseTime::class)]
#[CoversClass(Crossing::class)]
#[CoversClass(Line::class)]
final class CourseTimeCalculatorTest extends TestCase
{
    private const float LONGITUDE = 4.6;
    private const float LATITUDE = 49.87;
    /** In degrees. */
    private const float UNIT = 0.001;

    /**
     * @param list<array{0: float|int, 1: float|int, 2?: float|int}> $points
     * @param array{int, SailedDirection}|null $expected
     */
    #[DataProvider('runsFromOneLineToTheOther')]
    #[DataProvider('oneWayRuns')]
    #[DataProvider('roundTrips')]
    #[DataProvider('gaps')]
    #[DataProvider('positions')]
    public function testTheBestTime(CourseDirection $direction, array $points, ?array $expected): void
    {
        $time = new CourseTimeCalculator()->calculate(
            array_map(self::fix(...), $points),
            new Course('Course', self::line(0), self::line(10), $direction),
        );

        static::assertSame($expected, null === $time ? null : [$time->time, $time->direction]);
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection}|null}> */
    public static function runsFromOneLineToTheOther(): iterable
    {
        $forward = SailedDirection::StartToFinish;
        $backward = SailedDirection::FinishToStart;

        yield 'no point' => [CourseDirection::Any, [], null];
        yield 'one point' => [CourseDirection::Any, [[0, 5]], null];
        yield 'forward' => [CourseDirection::Any, [[0, -1], [2, 1], [8, 9], [10, 11]], [8_000, $forward]];
        yield 'backward' => [CourseDirection::Any, [[0, 11], [2, 9], [8, 1], [10, -1]], [8_000, $backward]];
        yield 'the time is interpolated' => [
            CourseDirection::Any,
            [[0, -1], [4, 3], [8, 7], [10, 17]],
            [7_600, $forward],
        ];
        yield 'the start line only' => [CourseDirection::Any, [[0, -1], [2, 1], [8, 9]], null];
        yield 'the first line again starts the time again' => [
            CourseDirection::Any,
            [[0, -1], [2, 1], [4, -1], [6, 1], [14, 9], [16, 11]],
            [10_000, $forward],
        ];
        yield 'the time stops at the first crossing of the last line' => [
            CourseDirection::Any,
            [[0, -1], [2, 1], [8, 9], [10, 11], [12, 9], [14, 11]],
            [8_000, $forward],
        ];
        yield 'the shortest run' => [
            CourseDirection::Any,
            [[0, -1], [2, 1], [10, 9], [12, 11], [14, 9], [20, 1], [22, -1]],
            [8_000, $backward],
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection}|null}> */
    public static function oneWayRuns(): iterable
    {
        yield 'one way, forward' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [8, 9], [10, 11]],
            [8_000, SailedDirection::StartToFinish],
        ];
        yield 'one way, backward' => [CourseDirection::OneWay, [[0, 11], [2, 9], [8, 1], [10, -1]], null];
        yield 'one way, with a faster return' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [10, 9], [12, 11], [14, 9], [16, 1], [18, -1]],
            [10_000, SailedDirection::StartToFinish],
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection}|null}> */
    public static function roundTrips(): iterable
    {
        yield 'round trip from the start line' => [
            CourseDirection::RoundTrip,
            [[0, -1], [2, 1], [8, 9], [10, 11], [15, 11], [17, 9], [23, 1], [25, -1]],
            [23_000, SailedDirection::StartToFinish],
        ];
        yield 'round trip from the finish line' => [
            CourseDirection::RoundTrip,
            [[0, 11], [2, 9], [8, 1], [10, -1], [12, 1], [18, 9], [20, 11]],
            [18_000, SailedDirection::FinishToStart],
        ];
        yield 'half a round trip' => [CourseDirection::RoundTrip, [[0, -1], [2, 1], [8, 9], [10, 11]], null];
        yield 'back before the other line' => [
            CourseDirection::RoundTrip,
            [[0, -1], [2, 1], [8, 9], [14, 1], [16, -1]],
            null,
        ];
        yield 'several crossings of the line of the turn' => [
            CourseDirection::RoundTrip,
            [[0, -1], [2, 1], [8, 9], [10, 11], [12, 9], [14, 11], [16, 9], [22, 1], [24, -1]],
            [22_000, SailedDirection::StartToFinish],
        ];
        yield 'the second round trip starts at the end of the first one' => [
            CourseDirection::RoundTrip,
            [
                [0, -1],
                [2, 1],
                [10, 9],
                [12, 11],
                [14, 9],
                [22, 1],
                [24, -1],
                [26, 1],
                [30, 9],
                [32, 11],
                [34, 9],
                [38, 1],
                [40, -1],
            ],
            [14_000, SailedDirection::StartToFinish],
        ];
        yield 'an unknown time at the turn' => [
            CourseDirection::RoundTrip,
            [[0, -1], [2, 1], [8, 9], [20, 11], [31, 9], [37, 1], [39, -1]],
            null,
        ];
        yield 'one known time at the turn' => [
            CourseDirection::RoundTrip,
            [[0, -1], [2, 1], [8, 9], [20, 11], [22, 9], [28, 1], [30, -1]],
            [28_000, SailedDirection::StartToFinish],
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection}|null}> */
    public static function gaps(): iterable
    {
        $forward = SailedDirection::StartToFinish;

        yield '10 s at a line' => [CourseDirection::Any, [[0, -1], [10, 1], [18, 9], [20, 11]], [14_000, $forward]];
        yield 'more than 10 s at the first line' => [
            CourseDirection::Any,
            [[0, -1], [10.001, 1], [18, 9], [20, 11]],
            null,
        ];
        yield 'more than 10 s at the last line' => [CourseDirection::Any, [[0, -1], [2, 1], [8, 9], [19, 11]], null];
        yield 'more than 10 s between the lines' => [
            CourseDirection::Any,
            [[0, -1], [2, 1], [600, 9], [602, 11]],
            [600_000, $forward],
        ];
        yield 'an earlier crossing does not replace an unknown one' => [
            CourseDirection::Any,
            [[0, -1], [2, 1], [4, -1], [16, 1], [22, 9], [24, 11]],
            null,
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection}|null}> */
    public static function positions(): iterable
    {
        $forward = SailedDirection::StartToFinish;

        yield 'beyond the end of a line' => [CourseDirection::Any, [[0, -1, 1.5], [2, 1, 1.5], [8, 9], [10, 11]], null];
        yield 'near the end of a line' => [
            CourseDirection::Any,
            [[0, -1, 0.9], [2, 1, 0.9], [8, 9], [10, 11]],
            [8_000, $forward],
        ];
        yield 'a point on each line' => [
            CourseDirection::Any,
            [[0, -1], [1, 0], [2, 1], [8, 9], [9, 10], [10, 11]],
            [8_000, $forward],
        ];
        yield 'both lines between two points' => [CourseDirection::Any, [[0, -5], [10, 15]], [5_000, $forward]];
        yield 'both lines between two points, backward' => [
            CourseDirection::Any,
            [[0, 15], [10, -5]],
            [5_000, SailedDirection::FinishToStart],
        ];
    }

    /**
     * @param array{0: float|int, 1: float|int, 2?: float|int} $point
     *
     * @return array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}
     */
    private static function fix(array $point): array
    {
        return [
            'time' => 1_766_300_000_000 + (int) round($point[0] * 1000),
            'latitude' => self::LATITUDE + (($point[2] ?? 0) * self::UNIT),
            'longitude' => self::LONGITUDE + ($point[1] * self::UNIT),
            'speed' => 5.0,
            'accuracy' => null,
        ];
    }

    /** @return array{type: 'LineString', coordinates: list<array{float, float}>} */
    private static function line(int $x): array
    {
        $longitude = self::LONGITUDE + ($x * self::UNIT);

        return [
            'type' => 'LineString',
            'coordinates' => [
                [$longitude, self::LATITUDE - self::UNIT],
                [$longitude, self::LATITUDE + self::UNIT],
            ],
        ];
    }
}
