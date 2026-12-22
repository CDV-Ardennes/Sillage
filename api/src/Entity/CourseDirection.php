<?php

declare(strict_types=1);

namespace App\Entity;

/** How a course is sailed (ADR 0025). */
enum CourseDirection: string
{
    /** From the start line to the finish line only. */
    case OneWay = 'one_way';
    /** From either line to the other. */
    case Any = 'any';
    /** From either line to the other, and back. */
    case RoundTrip = 'round_trip';
}
