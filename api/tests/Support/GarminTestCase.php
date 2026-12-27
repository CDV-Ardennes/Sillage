<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\GarminActivity;
use App\Entity\GarminConnection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Contracts\HttpClient\ResponseInterface;

/** Connects sailors to the fake Garmin, and sends its notifications. Each test starts without any connection. */
abstract class GarminTestCase extends SpeedSessionTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        FakeGarmin::reset();
        GarminLog::$messages = [];
    }

    #[\Override]
    protected function tearDown(): void
    {
        FakeGarmin::reset();
        parent::tearDown();
    }

    /** @param array<string, mixed>|null $json */
    protected function garmin(
        string $method,
        string $path,
        ?array $json = null,
        string $subject = self::CAMILLE,
    ): ResponseInterface {
        $options = ['auth_bearer' => FakeOidcProvider::accessToken($subject)];
        if (null !== $json) {
            $options['json'] = $json;
            $options['headers'] = [
                'Content-Type' => 'PATCH' === $method ? 'application/merge-patch+json' : 'application/ld+json',
            ];
        }

        return static::createClient()->request($method, '/api/garmin/' . $path, $options);
    }

    /** @return string the state of a new login */
    protected function startLogin(string $subject = self::CAMILLE): string
    {
        /** @var string|null $url */
        $url = $this->garmin('POST', 'connection', subject: $subject)->toArray()['url'] ?? null;
        static::assertResponseStatusCodeSame(200);
        static::assertIsString($url);
        $query = [];
        parse_str((string) parse_url($url, \PHP_URL_QUERY), $query);
        static::assertIsString($query['state'] ?? null);

        return $query['state'];
    }

    protected function connect(string $subject = self::CAMILLE): void
    {
        $this->garmin(
            'PUT',
            'connection',
            ['code' => FakeGarmin::CODE, 'state' => $this->startLogin($subject)],
            $subject,
        );
        static::assertResponseStatusCodeSame(200);
    }

    /** @param array<string, mixed> $notification */
    protected function notify(array $notification, string $path = 'test-webhook-secret'): void
    {
        static::createClient()->request('POST', '/garmin/webhook/' . $path, ['json' => $notification]);
    }

    /**
     * An activity of 3 points, as Garmin sends it.
     *
     * @param array<string, mixed> $summary replaces values of the summary
     *
     * @return array<string, mixed>
     */
    protected static function activity(
        int $id = 5_001_968_355,
        array $summary = [],
        ?int $start = null,
        string $userId = FakeGarmin::USER_ID,
    ): array {
        $start ??= time() - 86_400;
        $sample = static fn(int $second, float $speed): array => [
            'startTimeInSeconds' => $start + $second,
            'latitudeInDegree' => 49.77 + ($second / 10_000),
            'longitudeInDegree' => 4.72,
            'elevationInMeters' => 150.2,
            'heartRate' => 142,
            'speedMetersPerSecond' => $speed,
        ];

        return [
            'userId' => $userId,
            'summaryId' => $id . '-detail',
            'activityId' => $id,
            'summary' => [
                'activityType' => 'WINDSURFING_V2',
                'activityName' => 'Lac de Bairon',
                'deviceName' => 'fenix 8',
                'startTimeInSeconds' => $start,
                'durationInSeconds' => 3,
                'distanceInMeters' => 1234.5,
                'averageHeartRateInBeatsPerMinute' => 142,
                ...$summary,
            ],
            'samples' => [$sample(0, speed: 5.25), $sample(1, speed: 6), $sample(3, speed: 0)],
        ];
    }

    protected static function entityManager(): EntityManagerInterface
    {
        $entityManager = static::getContainer()->get(EntityManagerInterface::class);
        static::assertInstanceOf(EntityManagerInterface::class, $entityManager);
        $entityManager->clear();

        return $entityManager;
    }

    /** @return list<GarminConnection> */
    protected static function connections(): array
    {
        return self::entityManager()->getRepository(GarminConnection::class)->findAll();
    }

    /** @return list<GarminActivity> */
    protected static function activities(): array
    {
        return self::entityManager()->getRepository(GarminActivity::class)->findBy([], ['startedAt' => 'ASC']);
    }
}
