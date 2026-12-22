<?php

declare(strict_types=1);

namespace App\Course;

use App\Entity\Course;
use App\Repository\SpeedSessionCourseTimeRepository;
use App\Repository\SpeedSessionRepository;
use Doctrine\ORM\EntityManagerInterface;

/** Computes the times of the sessions that were there before a course or its lines (ADR 0025). */
final readonly class CourseTimeUpdater
{
    public function __construct(
        private SpeedSessionRepository $sessions,
        private SpeedSessionCourseTimeRepository $courseTimes,
        private CourseTimeWriter $writer,
        private EntityManagerInterface $entityManager,
    ) {}

    /** Forgets the times on a course. computeMissing() then computes them again. */
    public function forget(Course $course): void
    {
        $this->courseTimes->deleteOfCourse($course->id);
    }

    /**
     * @param callable(list<string>): iterable<string>|null $progress wraps the identifiers of the sessions
     *
     * @return int the number of sessions
     */
    public function computeMissing(?callable $progress = null): int
    {
        $ids = $this->courseTimes->findIncompleteSessions();
        foreach (null === $progress ? $ids : $progress($ids) as $id) {
            $session = $this->sessions->find($id);
            // Deleted with its profile since the list was read.
            if (null === $session) {
                continue;
            }

            $this->writer->write($session);
            // A session has thousands of points: only one stays in memory.
            $this->entityManager->detach($session);
        }

        return \count($ids);
    }
}
