<?php

declare(strict_types=1);

namespace App\ApiResource;

/** The time of a run at one line of the course. Only the sailor of the session reads it (ADR 0025). */
final readonly class CourseSplit
{
    public const string START = 'start';
    public const string FINISH = 'finish';

    public function __construct(
        /** The number of an intermediate line, from "1". At the turn of a round trip: "finish", or "start". */
        public string $line,
        /** In milliseconds since the start. */
        public int $time,
    ) {}
}
