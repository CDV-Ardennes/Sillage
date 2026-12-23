<?php

declare(strict_types=1);

namespace App\ApiResource;

use App\Entity\SailedDirection;

/**
 * One sailor in the ranking of a course. The other sailors can read it: it never has more than their nickname, their
 * club, their time, the day of the session and the direction sailed.
 */
final readonly class CourseRankingEntry
{
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        public int $rank,
        public string $nickname,
        /** Best time in milliseconds. */
        public int $time,
        /** Day of the session in France, such as 2026-12-22. The time of day isn't given. */
        public string $date,
        public SailedDirection $direction,
        /** Name of the club, null without a club. */
        public ?string $club,
    ) {}
}
