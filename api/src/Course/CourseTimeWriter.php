<?php

declare(strict_types=1);

namespace App\Course;

use App\Entity\SpeedSession;
use App\Repository\CourseRepository;
use App\Repository\SpeedSessionCourseTimeRepository;

/** Computes the best time of a saved session on each course whose lines it crosses, and saves it (ADR 0025). */
final readonly class CourseTimeWriter
{
    public function __construct(
        private CourseRepository $courses,
        private SpeedSessionCourseTimeRepository $courseTimes,
        private CourseTimeCalculator $calculator,
    ) {}

    public function write(SpeedSession $session): void
    {
        foreach ($this->courses->findCrossedBy($session->id) as $course) {
            $this->courseTimes->save($session->id, $course->id, $this->calculator->calculate($session->fixes, $course));
        }
    }
}
