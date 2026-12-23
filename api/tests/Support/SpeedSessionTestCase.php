<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\SpeedSession;
use App\Repository\SpeedSessionRepository;
use Symfony\Contracts\HttpClient\ResponseInterface;

/** Sends requests to /api/speed_sessions. Each test starts with two sailors, and without any session. */
abstract class SpeedSessionTestCase extends ProfileTestCase
{
    protected const string FIRST = '019b4622-6a00-7000-8000-000000000001';
    protected const string SECOND = '019b4622-6a00-7000-8000-000000000002';

    protected const array FIXES = [
        ['time' => 1_766_300_001_000, 'latitude' => 49.77, 'longitude' => 4.72, 'speed' => 5.25, 'accuracy' => 4],
        ['time' => 1_766_300_002_000, 'latitude' => 49.7701, 'longitude' => 4.7202, 'speed' => 6, 'accuracy' => null],
        ['time' => 1_766_300_003_500, 'latitude' => 49.7702, 'longitude' => 4.7204, 'speed' => 0],
    ];

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->send('POST', 'Camille');
        $this->send('POST', 'Dominique', self::DOMINIQUE);
    }

    /** @param array<string, mixed> $changes */
    protected function upload(
        array $changes = [],
        string $id = self::FIRST,
        string $subject = self::CAMILLE,
    ): ResponseInterface {
        return static::createClient()->request('PUT', '/api/speed_sessions/' . $id, [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
            'headers' => ['Content-Type' => 'application/ld+json'],
            'json' => [
                'boatType' => 'windfoil',
                'startedAt' => '2025-12-21T06:53:20.250Z',
                'endedAt' => '2025-12-21T07:53:20.750Z',
                'best100m' => 21.4,
                'best500m' => 19.8,
                'best1000m' => 18.25,
                'best1nm' => null,
                'fixes' => self::FIXES,
                ...$changes,
            ],
        ]);
    }

    protected function rank(bool $ranked, string $id = self::FIRST, string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('PATCH', '/api/speed_sessions/' . $id, [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
            'headers' => ['Content-Type' => 'application/merge-patch+json'],
            'json' => ['ranked' => $ranked],
        ]);
    }

    protected function delete(string $id = self::FIRST, string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('DELETE', '/api/speed_sessions/' . $id, [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
        ]);
    }

    protected function read(string $path = '', string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('GET', '/api/speed_sessions' . $path, [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
        ]);
    }

    /** @return list<SpeedSession> */
    protected function savedSessions(): array
    {
        $repository = static::getContainer()->get(SpeedSessionRepository::class);
        static::assertInstanceOf(SpeedSessionRepository::class, $repository);

        return $repository->findBy([], ['id' => 'ASC']);
    }
}
