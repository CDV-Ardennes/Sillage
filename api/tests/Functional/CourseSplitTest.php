<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\CourseDirection;
use App\Entity\SailedDirection;
use App\Tests\Support\CourseTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

/** The times at the lines between the first one and the last one, in /api/course_times. */
#[CoversNothing]
final class CourseSplitTest extends CourseTestCase
{
    public function testTheSplitTimesComeInTheOrderSailed(): void
    {
        // The other sailor crosses the lines too: only the sailor who asks gets their own split times.
        $this->courseId = $this->createCourse(intermediateLines: [50, 150]);
        $this->upload(['fixes' => self::sailCourse(40)]);
        $this->upload(['fixes' => self::sailCourse(80)], self::SECOND, self::DOMINIQUE);

        static::assertSame(
            [['line' => '1', 'time' => 10_000], ['line' => '2', 'time' => 30_000]],
            $this->splits($this->courseId),
        );
        static::assertStringNotContainsString('splits', $this->courseRanking()->getContent());
    }

    public function testTheSplitTimesOfTheOtherDirectionAreReversed(): void
    {
        $course = $this->createCourse(intermediateLines: [50, 150]);
        $this->upload(['fixes' => self::sailCourse(40, SailedDirection::FinishToStart)]);

        static::assertSame(
            [['line' => '2', 'time' => 10_000], ['line' => '1', 'time' => 30_000]],
            $this->splits($course),
        );
    }

    public function testARoundTripHasATimeAtTheTurn(): void
    {
        $withoutLines = $this->createCourse(CourseDirection::RoundTrip);
        $withALine = $this->createCourse(CourseDirection::RoundTrip, intermediateLines: [50]);
        $this->upload(['fixes' => [
            ...self::sailCourse(40),
            ...self::sailCourse(40, SailedDirection::FinishToStart, second: 61),
        ]]);

        static::assertSame([['line' => 'finish', 'time' => 40_000]], $this->splits($withoutLines));
        static::assertSame(
            [
                ['line' => '1', 'time' => 10_000],
                ['line' => 'finish', 'time' => 40_000],
                ['line' => '1', 'time' => 91_000],
            ],
            $this->splits($withALine),
        );
    }

    public function testARoundTripFromTheFinishLineTurnsAtTheStartLine(): void
    {
        $course = $this->createCourse(CourseDirection::RoundTrip);
        $this->upload(['fixes' => [
            ...self::sailCourse(40, SailedDirection::FinishToStart),
            ...self::sailCourse(40, second: 61),
        ]]);

        static::assertSame([['line' => 'start', 'time' => 40_000]], $this->splits($course));
    }

    public function testATimeComputedBeforeTheSplitTimesHasNone(): void
    {
        $course = $this->createCourse(CourseDirection::RoundTrip);
        $this->upload(['fixes' => [
            ...self::sailCourse(40),
            ...self::sailCourse(40, SailedDirection::FinishToStart, second: 61),
        ]]);
        self::entityManager()->getConnection()->executeStatement("UPDATE speed_session_course_time SET splits = '[]'");

        static::assertSame([], $this->splits($course));
    }

    public function testASessionThatMissesALineHasNoTime(): void
    {
        // The line is after the finish line, which the boat crosses first.
        $course = $this->createCourse(CourseDirection::OneWay, intermediateLines: [230]);
        $this->upload(['fixes' => self::sailCourse(40)]);

        static::assertNotContains($course, array_column($this->ownTimes(), 'courseId'));
    }

    /** @return list<array{line: string, time: int}> */
    private function splits(string $courseId): array
    {
        $times = array_column($this->ownTimes(), 'splits', 'courseId');
        /** @var list<array{'@type': string, line: string, time: int}> $splits */
        $splits = $times[$courseId] ?? [];

        return array_map(static fn(array $split): array => [
            'line' => $split['line'],
            'time' => $split['time'],
        ], $splits);
    }
}
