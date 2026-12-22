<?php

declare(strict_types=1);

namespace App\Garmin;

/** What Garmin tells in one request. The sailors are given by their id at Garmin. */
final readonly class Notification
{
    /**
     * @param list<ReceivedActivity>  $activities
     * @param list<string>            $disconnections the sailors who disconnected Sillage at Garmin
     * @param array<array-key, bool>  $sharing        by sailor: true when they share their activities
     */
    public function __construct(
        public array $activities,
        public array $disconnections,
        public array $sharing,
    ) {}
}
