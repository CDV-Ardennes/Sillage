<?php

declare(strict_types=1);

namespace App\Tests\Unit\Course;

use App\Course\CourseTime;
use App\Course\CourseTimeCalculator;
use App\Course\Route;
use App\Course\Run;
use App\Course\RunTracker;
use App\Entity\CourseDirection;
use App\Entity\SailedDirection;
use App\Tests\Support\CourseRunTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;

/** The start line is at x = 0, the line 1 at x = 3, the line 2 at x = 6 and the finish line at x = 10. */
#[CoversClass(CourseTimeCalculator::class)]
#[CoversClass(CourseTime::class)]
#[CoversClass(Route::class)]
#[CoversClass(Run::class)]
#[CoversClass(RunTracker::class)]
final class IntermediateLineTest extends CourseRunTestCase
{
    /**
     * @param list<array{0: float|int, 1: float|int, 2?: float|int}> $points
     * @param array{int, SailedDirection, list<int>}|null $expected
     */
    #[DataProvider('linesInOrder')]
    #[DataProvider('missedLines')]
    #[DataProvider('linesOutOfTheirTurn')]
    #[DataProvider('linesCrossedAgain')]
    #[DataProvider('roundTrips')]
    #[DataProvider('gaps')]
    public function testTheBestTime(CourseDirection $direction, array $points, ?array $expected): void
    {
        $time = new CourseTimeCalculator()->calculate(
            array_map(self::fix(...), $points),
            self::course($direction, 0, 3, 6, 10),
        );

        static::assertSame($expected, null === $time ? null : [$time->time, $time->direction, $time->splits]);
    }

    public function testTheOrderOfTheLinesIsTheOneOfTheCourse(): void
    {
        // The boat goes to x = 7, back to x = 2, then to the finish line.
        $course = self::course(CourseDirection::OneWay, 0, 6, 3, 10);
        $points = [[0, -1], [2, 1], [4, 5], [6, 7], [8, 5], [10, 4], [12, 2], [14, 4], [16, 9], [18, 11]];

        $time = new CourseTimeCalculator()->calculate(array_map(self::fix(...), $points), $course);

        static::assertSame([16_000, [4_000, 10_000]], [$time?->time, $time?->splits]);
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection, list<int>}|null}> */
    public static function linesInOrder(): iterable
    {
        yield 'every line in order' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [6, 4], [8, 5], [10, 7], [12, 9], [14, 11]],
            [12_000, SailedDirection::StartToFinish, [4_000, 8_000]],
        ];
        yield 'all the lines between two points' => [
            CourseDirection::OneWay,
            [[0, -5], [10, 15]],
            [5_000, SailedDirection::StartToFinish, [1_500, 3_000]],
        ];
        yield 'any direction, forward' => [
            CourseDirection::Any,
            [[0, -1], [2, 1], [4, 2], [6, 4], [8, 5], [10, 7], [12, 9], [14, 11]],
            [12_000, SailedDirection::StartToFinish, [4_000, 8_000]],
        ];
        yield 'any direction, backward' => [
            CourseDirection::Any,
            [[0, 11], [2, 9], [4, 7], [6, 5], [8, 4], [10, 2], [12, 1], [14, -1]],
            [12_000, SailedDirection::FinishToStart, [4_000, 8_000]],
        ];
        yield 'one way, backward' => [
            CourseDirection::OneWay,
            [[0, 11], [2, 9], [4, 7], [6, 5], [8, 4], [10, 2], [12, 1], [14, -1]],
            null,
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection, list<int>}|null}> */
    public static function missedLines(): iterable
    {
        yield 'the line 1 is missed' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2, 1.5], [6, 4, 1.5], [8, 5], [10, 7], [12, 9], [14, 11]],
            null,
        ];
        yield 'the line 2 is missed' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [6, 4], [8, 5, 1.5], [10, 7, 1.5], [12, 9], [14, 11]],
            null,
        ];
        yield 'the line 1 is missed backward' => [
            CourseDirection::Any,
            [[0, 11], [2, 9], [4, 7], [6, 5], [8, 4, 1.5], [10, 2, 1.5], [12, 1], [14, -1]],
            null,
        ];
        yield 'back to the line that was missed, then the next ones again' => [
            CourseDirection::OneWay,
            [
                [0, -1],
                [2, 1],
                [4, 2, 1.5],
                [6, 4, 1.5],
                [8, 5],
                [10, 7],
                [12, 5],
                [14, 4],
                [16, 2],
                [18, 4],
                [20, 5],
                [22, 7],
                [24, 9],
                [26, 11],
            ],
            [24_000, SailedDirection::StartToFinish, [14_000, 20_000]],
        ];
        yield 'back to the line that was missed, without the next one again' => [
            CourseDirection::OneWay,
            [
                [0, -1],
                [2, 1],
                [4, 2, 1.5],
                [6, 4, 1.5],
                [8, 5],
                [10, 7],
                [12, 7, 1.5],
                [14, 2, 1.5],
                [16, 2],
                [18, 4],
                [20, 4, 1.5],
                [22, 7, 1.5],
                [24, 9],
                [26, 11],
            ],
            null,
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection, list<int>}|null}> */
    public static function linesOutOfTheirTurn(): iterable
    {
        yield 'the line 1 again after the line 2' => [
            CourseDirection::OneWay,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 5],
                [10, 7],
                [12, 5],
                [14, 4],
                [16, 2],
                [18, 2, 1.5],
                [20, 9, 1.5],
                [22, 9],
                [24, 11],
            ],
            [22_000, SailedDirection::StartToFinish, [4_000, 8_000]],
        ];
        yield 'the last line before the line 2' => [
            CourseDirection::OneWay,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 4, 1.5],
                [10, 9, 1.5],
                [12, 9],
                [14, 11],
                [16, 9],
                [18, 7],
                [20, 5],
                [22, 7],
                [24, 9],
                [26, 11],
            ],
            [24_000, SailedDirection::StartToFinish, [4_000, 18_000]],
        ];
        yield 'the start line after the line 1' => [
            CourseDirection::OneWay,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 4, 1.5],
                [10, 1, 1.5],
                [12, 1],
                [14, -1],
                [16, -1, 1.5],
                [18, 5, 1.5],
                [20, 5],
                [22, 7],
                [24, 9],
                [26, 11],
            ],
            [24_000, SailedDirection::StartToFinish, [4_000, 20_000]],
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection, list<int>}|null}> */
    public static function linesCrossedAgain(): iterable
    {
        yield 'the first crossing in its turn gives the split time' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [6, 4], [8, 2], [10, 4], [12, 5], [14, 7], [16, 9], [18, 11]],
            [16_000, SailedDirection::StartToFinish, [4_000, 12_000]],
        ];
        yield 'the start line before the line 1 starts the time again' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, -1], [6, 1], [8, 2], [10, 4], [12, 5], [14, 7], [16, 9], [18, 11]],
            [12_000, SailedDirection::StartToFinish, [4_000, 8_000]],
        ];
        yield 'the start line and the line 1 start the time again' => [
            CourseDirection::OneWay,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 2],
                [10, 1],
                [12, -1],
                [14, 1],
                [16, 2],
                [18, 4],
                [20, 5],
                [22, 7],
                [24, 9],
                [26, 11],
            ],
            [12_000, SailedDirection::StartToFinish, [4_000, 8_000]],
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection, list<int>}|null}> */
    public static function roundTrips(): iterable
    {
        yield 'from the start line' => [
            CourseDirection::RoundTrip,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 5],
                [10, 7],
                [12, 9],
                [14, 11],
                [16, 9],
                [18, 7],
                [20, 5],
                [22, 4],
                [24, 2],
                [26, 1],
                [28, -1],
            ],
            [26_000, SailedDirection::StartToFinish, [4_000, 8_000, 12_000, 18_000, 22_000]],
        ];
        yield 'from the finish line' => [
            CourseDirection::RoundTrip,
            [
                [0, 11],
                [2, 9],
                [4, 7],
                [6, 5],
                [8, 4],
                [10, 2],
                [12, 1],
                [14, -1],
                [16, 1],
                [18, 2],
                [20, 4],
                [22, 5],
                [24, 7],
                [26, 9],
                [28, 11],
            ],
            [26_000, SailedDirection::FinishToStart, [4_000, 8_000, 12_000, 18_000, 22_000]],
        ];
        yield 'half a round trip' => [
            CourseDirection::RoundTrip,
            [[0, -1], [2, 1], [4, 2], [6, 4], [8, 5], [10, 7], [12, 9], [14, 11]],
            null,
        ];
        yield 'a line missed on the way back' => [
            CourseDirection::RoundTrip,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 5],
                [10, 7],
                [12, 9],
                [14, 11],
                [16, 9],
                [18, 7, 1.5],
                [20, 5, 1.5],
                [22, 4],
                [24, 2],
                [26, 1],
                [28, -1],
            ],
            null,
        ];
        yield 'back before the turn' => [
            CourseDirection::RoundTrip,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 5],
                [10, 7],
                [12, 9],
                [14, 7],
                [16, 5],
                [18, 4],
                [20, 2],
                [22, 1],
                [24, -1],
            ],
            null,
        ];
    }

    /** @return iterable<string, array{CourseDirection, list<array{0: float|int, 1: float|int, 2?: float|int}>, array{int, SailedDirection, list<int>}|null}> */
    public static function gaps(): iterable
    {
        yield 'at an intermediate line' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [15, 4], [17, 5], [19, 7], [21, 9], [23, 11]],
            null,
        ];
        yield 'at a line also crossed without a gap in its turn' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [15, 4], [17, 2], [19, 4], [21, 5], [23, 7], [25, 9], [27, 11]],
            [25_000, SailedDirection::StartToFinish, [15_000, 21_000]],
        ];
        yield 'at a line already crossed without a gap' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [6, 4], [8, 2], [19, 4], [21, 5], [23, 7], [25, 9], [27, 11]],
            [25_000, SailedDirection::StartToFinish, [4_000, 21_000]],
        ];
        yield 'at a line out of its turn' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [6, 4], [8, 5], [10, 7], [12, 5], [23, 7], [25, 9], [27, 11]],
            [25_000, SailedDirection::StartToFinish, [4_000, 8_000]],
        ];
        yield 'between the lines' => [
            CourseDirection::OneWay,
            [[0, -1], [2, 1], [4, 2], [6, 4], [66, 5], [68, 7], [70, 9], [72, 11]],
            [70_000, SailedDirection::StartToFinish, [4_000, 66_000]],
        ];
        yield 'an earlier run does not replace the one with a gap' => [
            CourseDirection::OneWay,
            [
                [0, -1],
                [2, 1],
                [4, 2],
                [6, 4],
                [8, 2],
                [10, 1],
                [12, -1],
                [14, 1],
                [16, 2],
                [27, 4],
                [29, 5],
                [31, 7],
                [33, 9],
                [35, 11],
            ],
            null,
        ];
    }
}
