<?php

declare(strict_types=1);

namespace App\Course;

use App\Entity\SailedDirection;

/** A run on a course. */
final readonly class CourseTime
{
    public function __construct(
        /** In milliseconds. */
        public int $time,
        public SailedDirection $direction,
    ) {}

    /** Null when the time of a crossing isn't known. */
    public static function between(Crossing $first, Crossing $last): ?self
    {
        if (null === $first->time || null === $last->time) {
            return null;
        }

        return new self(
            (int) round($last->time - $first->time),
            $first->isStartLine ? SailedDirection::StartToFinish : SailedDirection::FinishToStart,
        );
    }

    public function isFasterThan(?self $other): bool
    {
        return null === $other || $this->time < $other->time;
    }
}
