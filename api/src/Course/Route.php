<?php

declare(strict_types=1);

namespace App\Course;

use App\Entity\CourseDirection;
use App\Entity\SailedDirection;

/** The lines of a course in the order of a run (ADR 0025). A round trip has the same lines twice, except at the turn. */
final readonly class Route
{
    private function __construct(
        public SailedDirection $direction,
        /** @var non-empty-list<int> the positions of the lines in the course: 0 is the start line */
        public array $lines,
    ) {}

    /** @return non-empty-list<self> every way to sail a course */
    public static function findAll(CourseDirection $direction, int $lineCount): array
    {
        $forward = range(0, $lineCount - 1);
        $backward = range($lineCount - 1, end: 0);

        return match ($direction) {
            CourseDirection::OneWay => [new self(SailedDirection::StartToFinish, $forward)],
            CourseDirection::Any => [
                new self(SailedDirection::StartToFinish, $forward),
                new self(SailedDirection::FinishToStart, $backward),
            ],
            CourseDirection::RoundTrip => [
                new self(SailedDirection::StartToFinish, [...$forward, ...\array_slice($backward, offset: 1)]),
                new self(SailedDirection::FinishToStart, [...$backward, ...\array_slice($forward, offset: 1)]),
            ],
        };
    }

    /** @return list<int> the lines that have a split time: all of them, except the first one and the last one */
    public function splitLines(): array
    {
        return \array_slice($this->lines, offset: 1, length: -1);
    }
}
