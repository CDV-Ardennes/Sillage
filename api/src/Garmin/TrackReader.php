<?php

declare(strict_types=1);

namespace App\Garmin;

use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Reads the points of an activity of Garmin. Only their time, position and speed leave this class. */
final readonly class TrackReader
{
    public function __construct(
        #[Autowire(service: 'garmin.logger')]
        private LoggerInterface $logger,
    ) {}

    /**
     * The points that have a time, a position and a speed, in time order.
     *
     * @return list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: null}>
     */
    public function read(Payload $activity): array
    {
        $fixes = [];
        $first = null;
        $located = null;
        foreach ($activity->objects('samples') as $sample) {
            $first ??= $sample;
            $time = $sample->int('startTimeInSeconds') ?? 0;
            $latitude = self::within(90.0, $sample->float('latitudeInDegree'));
            $longitude = self::within(180.0, $sample->float('longitudeInDegree'));
            if ($time <= 0 || null === $latitude || null === $longitude) {
                continue;
            }

            $located ??= $sample;
            $speed = $sample->float('speedMetersPerSecond') ?? -1.0;
            if ($speed < 0) {
                continue;
            }

            // Two points can't have the same time.
            $fixes[$time] ??= [
                'time' => $time * 1000,
                'latitude' => $latitude,
                'longitude' => $longitude,
                'speed' => $speed,
                'accuracy' => null,
            ];
        }

        if ([] === $fixes) {
            $this->logger->warning(
                null === $located
                    ? 'An activity of Garmin has no position. Fields of a point: {fields}'
                    : 'An activity of Garmin has positions without a speed. Fields of a point: {fields}',
                ['fields' => ($located ?? $first)?->fields() ?? ''],
            );
        }

        ksort($fixes);

        return array_values($fixes);
    }

    private static function within(float $limit, ?float $degrees): ?float
    {
        return null !== $degrees && abs($degrees) <= $limit ? $degrees : null;
    }
}
