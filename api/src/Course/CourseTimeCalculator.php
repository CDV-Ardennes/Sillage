<?php

declare(strict_types=1);

namespace App\Course;

use App\Entity\Course;

/**
 * The best time of a session on a course, with the definition of ADR 0025: from the last crossing of the first line to
 * the next crossing of the last one, with all the others in order between them.
 */
final readonly class CourseTimeCalculator
{
    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes in time
     *                                                                                                      order
     */
    public function calculate(array $fixes, Course $course): ?CourseTime
    {
        $lines = array_map(static fn(array $points): Line => new Line($points), $course->lines['coordinates']);
        $trackers = array_map(
            static fn(Route $route): RunTracker => new RunTracker($route),
            Route::findAll($course->direction, \count($lines)),
        );

        $best = null;
        foreach (Crossing::findAll($fixes, $lines) as $crossing) {
            foreach ($trackers as $tracker) {
                $time = $tracker->cross($crossing);
                if (null !== $time && $time->isFasterThan($best)) {
                    $best = $time;
                }
            }
        }

        return $best;
    }
}
