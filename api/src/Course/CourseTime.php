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
        /** @var list<int> in milliseconds since the start, at each line between the first one and the last one */
        public array $splits = [],
    ) {}

    /** Null when the time of a crossing isn't known. */
    public static function of(Run $run, Crossing $finish, SailedDirection $direction): ?self
    {
        $start = $run->start->time;
        if (null === $start || null === $finish->time) {
            return null;
        }

        $splits = [];
        foreach ($run->splits as $split) {
            if (null === $split->time) {
                return null;
            }

            $splits[] = (int) round($split->time - $start);
        }

        return new self((int) round($finish->time - $start), $direction, $splits);
    }

    public function isFasterThan(?self $other): bool
    {
        return null === $other || $this->time < $other->time;
    }
}
