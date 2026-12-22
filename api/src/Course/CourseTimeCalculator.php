<?php

declare(strict_types=1);

namespace App\Course;

use App\Entity\Course;
use App\Entity\CourseDirection;
use App\Entity\SailedDirection;

/**
 * The best time of a session on a course, with the definition of ADR 0025: from the last crossing of the first line to
 * the next crossing of the last one.
 */
final readonly class CourseTimeCalculator
{
    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes in time
     *                                                                                                      order
     */
    public function calculate(array $fixes, Course $course): ?CourseTime
    {
        $crossings = Crossing::findAll($fixes, new Line($course->startLine), new Line($course->finishLine));
        $runs = CourseDirection::RoundTrip === $course->direction
            ? self::findRoundTrips($crossings)
            : self::findPassages($crossings);

        $best = null;
        foreach ($runs as [$first, $last]) {
            $time = CourseTime::between($first, $last);
            if (null !== $time && self::isAllowed($time, $course->direction) && $time->isFasterThan($best)) {
                $best = $time;
            }
        }

        return $best;
    }

    private static function isAllowed(CourseTime $time, CourseDirection $direction): bool
    {
        return CourseDirection::OneWay !== $direction || SailedDirection::StartToFinish === $time->direction;
    }

    /**
     * From one line to the other. Between two crossings that follow each other, no line is crossed again.
     *
     * @param list<Crossing> $crossings
     *
     * @return iterable<array{Crossing, Crossing}>
     */
    private static function findPassages(array $crossings): iterable
    {
        $previous = null;
        foreach ($crossings as $crossing) {
            if (null !== $previous && $crossing->isStartLine !== $previous->isStartLine) {
                yield [$previous, $crossing];
            }

            $previous = $crossing;
        }
    }

    /**
     * From one line to the other, and back. The other line can be crossed several times during the turn, and at least
     * one of these times must be known.
     *
     * @param list<Crossing> $crossings
     *
     * @return iterable<array{Crossing, Crossing}>
     */
    private static function findRoundTrips(array $crossings): iterable
    {
        $first = null;
        $isTurnKnown = false;
        $previous = null;
        foreach ($crossings as $crossing) {
            if (null !== $previous && $crossing->isStartLine !== $previous->isStartLine) {
                if (null !== $first && $isTurnKnown) {
                    yield [$first, $crossing];
                }

                // The line that the boat leaves is the first one of the next round trip.
                $first = $previous;
                $isTurnKnown = false;
            }

            $isTurnKnown = $isTurnKnown || null !== $crossing->time;
            $previous = $crossing;
        }
    }
}
