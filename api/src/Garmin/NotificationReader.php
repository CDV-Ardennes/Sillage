<?php

declare(strict_types=1);

namespace App\Garmin;

use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

use function Symfony\Component\String\u;

/**
 * Reads the notifications of Garmin: with TrackReader, the only class that knows the names of their fields.
 * Everything that a session doesn't need is dropped here, the heart rate included.
 *
 * The names come from public open source integrations (ADR 0028). The log tells what was received and why an activity is
 * dropped, without any value of the sailor.
 */
final readonly class NotificationReader
{
    private const array SPORTS = [
        'SAILING' => Sport::Sailing,
        'SAILING_V2' => Sport::Sailing,
        'WINDSURFING' => Sport::Windsurfing,
        'WINDSURFING_V2' => Sport::Windsurfing,
        'KITEBOARDING' => Sport::Kitesurfing,
        'KITEBOARDING_V2' => Sport::Kitesurfing,
        'WIND_KITE_SURFING' => Sport::WindKiteSurfing,
        'OTHER' => Sport::Other,
    ];

    /** The length of the column. */
    private const int DEVICE_LENGTH = 100;

    public function __construct(
        #[Autowire(service: 'garmin.logger')]
        private LoggerInterface $logger,
        private TrackReader $track,
    ) {}

    /** @throws \JsonException */
    public function read(string $json): Notification
    {
        $payload = Payload::fromJson($json);
        $this->logger->info('A notification of Garmin was received: {fields}', ['fields' => $payload->fields()]);

        $activities = [];
        foreach ($payload->objects('activityDetails') as $item) {
            $activities[] = $this->readActivity($item);
        }

        $disconnections = [];
        foreach ($payload->objects('deregistrations') as $item) {
            $disconnections[] = $item->string('userId');
        }

        $sharing = [];
        foreach ($payload->objects('userPermissionsChange') as $item) {
            $sharing[$item->string('userId') ?? ''] = $item->object('permissions')->contains(
                GarminUser::ACTIVITY_PERMISSION,
            );
        }

        return new Notification(
            array_values(array_filter($activities)),
            array_values(array_filter($disconnections)),
            $sharing,
        );
    }

    /** Null when nothing can be imported from it. */
    private function readActivity(Payload $item): ?ReceivedActivity
    {
        $userId = $item->string('userId');
        $activityId = $item->int('activityId') ?? $item->string('activityId');
        if (null === $userId || null === $activityId) {
            $this->logger->warning('An activity of Garmin has unknown fields: {fields}', ['fields' => $item->fields()]);

            return null;
        }

        $summary = $item->object('summary');
        $type = strtoupper($summary->string('activityType') ?? '');
        $sport = self::SPORTS[$type] ?? null;
        if (null === $sport) {
            $this->logger->warning('An activity of Garmin has a type that is not imported: {type}', ['type' => $type]);

            return null;
        }

        $fixes = $this->track->read($item);
        $device = u($summary->string('deviceName') ?? '')->truncate(self::DEVICE_LENGTH)->toString();

        return [] === $fixes
            ? null
            : new ReceivedActivity(
                $userId,
                (string) $activityId,
                $sport,
                '' === $device ? null : $device,
                $summary->float('distanceInMeters'),
                $fixes,
            );
    }
}
