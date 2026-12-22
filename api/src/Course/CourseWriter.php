<?php

declare(strict_types=1);

namespace App\Course;

use App\Entity\Course;
use Doctrine\ORM\EntityManagerInterface;

/** Saves a course together with the times of the sessions on it, so that its ranking is never wrong (ADR 0025). */
final readonly class CourseWriter
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private CourseTimeUpdater $courseTimes,
    ) {}

    public function save(Course $course): void
    {
        // Empty for a new course.
        $saved = $this->entityManager->getUnitOfWork()->getOriginalEntityData($course);
        $isOnlyRenamed =
            ($saved['startLine'] ?? null) === $course->startLine
            && ($saved['finishLine'] ?? null) === $course->finishLine
            && ($saved['direction'] ?? null) === $course->direction;

        $this->entityManager->wrapInTransaction(function () use ($course, $isOnlyRenamed): void {
            $this->entityManager->persist($course);
            $this->entityManager->flush();
            if ($isOnlyRenamed) {
                return;
            }

            // Many long sessions can go over the 30 s of PHP.
            set_time_limit(0);
            $this->courseTimes->forget($course);
            $this->courseTimes->computeMissing();
        });
    }
}
