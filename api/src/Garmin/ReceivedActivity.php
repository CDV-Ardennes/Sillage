<?php

declare(strict_types=1);

namespace App\Garmin;

/** An activity of a notification, with only what a session needs. */
final readonly class ReceivedActivity
{
    /**
     * @param non-empty-list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: null}> $fixes in time order
     */
    // @mago-expect lint:excessive-parameter-list - One parameter per value that is kept.
    public function __construct(
        public string $garminUserId,
        public string $activityId,
        public Sport $sport,
        public ?string $device,
        /** In meters. */
        public ?float $distance,
        public array $fixes,
    ) {}
}
