<?php

declare(strict_types=1);

namespace App\ApiResource;

/**
 * One sailor in a ranking. The other sailors can read it: it never has more than their nickname, their club, their speed
 * and the day of the session.
 */
final readonly class RankingEntry
{
    public function __construct(
        public int $rank,
        public string $nickname,
        /** Best average speed in knots. */
        public float $speed,
        /** Day of the session in France, such as 2026-12-22. The time of day isn't given. */
        public string $date,
        /** Name of the club, null without a club. */
        public ?string $club,
    ) {}
}
