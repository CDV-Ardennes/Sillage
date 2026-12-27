<?php

declare(strict_types=1);

namespace App\Tests\Unit\Garmin;

use App\Garmin\NotificationReader;
use App\Garmin\Payload;
use App\Garmin\TrackReader;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use Symfony\Component\ErrorHandler\BufferingLogger;

#[CoversClass(NotificationReader::class)]
#[CoversClass(TrackReader::class)]
#[CoversClass(Payload::class)]
final class NotificationReaderTest extends TestCase
{
    private BufferingLogger $logger;

    #[\Override]
    protected function setUp(): void
    {
        $this->logger = new BufferingLogger();
    }

    public function testThePointsAreInTimeOrderAndComplete(): void
    {
        $fixes = $this->read([
            self::sample(3),
            self::sample(1),
            self::sample(1, speed: 9),
            ['startTimeInSeconds' => 2, 'heartRate' => 142],
            self::sample(4, latitude: 91),
            self::sample(5, speed: -1),
        ]);

        static::assertSame([1000, 3000], array_column($fixes, 'time'));
        static::assertSame([5.0, 5.0], array_column($fixes, 'speed'));
        static::assertSame([['fields' => 'activityDetails']], $this->loggedValues());
    }

    public function testTheLogTellsThatTheSpeedHasAnotherName(): void
    {
        static::assertSame(
            [],
            $this->read([
                [
                    'startTimeInSeconds' => 1,
                    'latitudeInDegree' => 49.77,
                    'longitudeInDegree' => 4.72,
                    'velocity' => 5.25,
                ],
            ]),
        );

        static::assertSame(
            [
                ['fields' => 'activityDetails'],
                ['fields' => 'startTimeInSeconds, latitudeInDegree, longitudeInDegree, velocity'],
            ],
            $this->loggedValues(),
        );
    }

    public function testTheLogTellsAnActivityWithoutPosition(): void
    {
        static::assertSame([], $this->read([['startTimeInSeconds' => 1, 'heartRate' => 142]]));

        static::assertSame(
            [['fields' => 'activityDetails'], ['fields' => 'startTimeInSeconds, heartRate']],
            $this->loggedValues(),
        );
    }

    public function testTheLogTellsAnUnknownType(): void
    {
        static::assertSame([], $this->read([self::sample(1)], 'WINGFOILING'));

        static::assertSame([['fields' => 'activityDetails'], ['type' => 'WINGFOILING']], $this->loggedValues());
    }

    public function testAnUnexpectedNotificationIsEmpty(): void
    {
        foreach ([
            '[]',
            'null',
            '{"activityDetails":{"a":1},"deregistrations":[{}],"dailies":[{"steps":3}]}',
        ] as $json) {
            $notification = new NotificationReader($this->logger, new TrackReader($this->logger))->read($json);
            static::assertSame([], $notification->activities);
            static::assertSame([], $notification->disconnections);
            static::assertSame([], $notification->sharing);
        }

        // Otherwise, the logger prints them.
        $this->logger->cleanLogs();
    }

    /**
     * @param list<array<string, int|float>> $samples
     *
     * @return list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: null}>
     */
    private function read(array $samples, string $type = 'SAILING_V2'): array
    {
        $notification = new NotificationReader($this->logger, new TrackReader($this->logger))->read(json_encode(
            [
                'activityDetails' => [
                    [
                        'userId' => 'user',
                        'activityId' => 1,
                        'summary' => ['activityType' => $type],
                        'samples' => $samples,
                    ],
                ],
            ],
            \JSON_THROW_ON_ERROR,
        ));

        return $notification->activities[0]->fixes ?? [];
    }

    /** @return list<array<string, string>> the values of each message */
    private function loggedValues(): array
    {
        /** @var list<array{string, string, array<string, string>}> $logs */
        $logs = $this->logger->cleanLogs();

        return array_column($logs, column_key: 2);
    }

    /** @return array<string, int|float> */
    private static function sample(int $time, float $latitude = 49.77, float $speed = 5): array
    {
        return [
            'startTimeInSeconds' => $time,
            'latitudeInDegree' => $latitude,
            'longitudeInDegree' => 4.72,
            'speedMetersPerSecond' => $speed,
        ];
    }
}
