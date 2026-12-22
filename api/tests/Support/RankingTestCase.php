<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\RecordArea;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Contracts\HttpClient\ResponseInterface;

/** Sends requests to /api/rankings. Each test has a square area of its own, far from the lakes of the fixtures. */
abstract class RankingTestCase extends SpeedSessionTestCase
{
    /** The west side of the area. Its width is about 1,430 m. */
    protected const float WEST = 5.0;
    protected const float LATITUDE = 50.0;

    private const string AREA_NAME = 'Area of the tests';
    /** At the latitude of the area. */
    private const float METERS_PER_DEGREE = 71_555;

    protected string $areaId;

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->areaId = $this->createArea(self::WEST, self::WEST + 0.02);
    }

    #[\Override]
    protected function tearDown(): void
    {
        self::entityManager()
            ->createQueryBuilder()
            ->delete(RecordArea::class, 'a')
            ->where('a.name = :name')
            ->setParameter('name', self::AREA_NAME)
            ->getQuery()
            ->execute();
        parent::tearDown();
    }

    protected static function entityManager(): EntityManagerInterface
    {
        $entityManager = static::getContainer()->get(EntityManagerInterface::class);
        static::assertInstanceOf(EntityManagerInterface::class, $entityManager);

        return $entityManager;
    }

    protected function createArea(float $west, float $east): string
    {
        $area = new RecordArea(self::AREA_NAME, self::rectangle($west, $east));
        $entityManager = self::entityManager();
        $entityManager->persist($area);
        $entityManager->flush();

        return $area->id->toRfc4122();
    }

    /** @return array{type: 'Polygon', coordinates: list<list<array{float, float}>>} */
    protected static function rectangle(float $west, float $east): array
    {
        return [
            'type' => 'Polygon',
            'coordinates' => [[
                [$west, self::LATITUDE - 0.01],
                [$east, self::LATITUDE - 0.01],
                [$east, self::LATITUDE + 0.01],
                [$west, self::LATITUDE + 0.01],
                [$west, self::LATITUDE - 0.01],
            ]],
        ];
    }

    /**
     * Points every second to the east.
     *
     * @param float $meters start of the run, from the west side of the area
     * @param float $speed in m/s
     *
     * @return list<array{time: int, latitude: float, longitude: float, speed: float}>
     */
    protected static function sail(float $meters, float $speed, int $count, int $second = 0): array
    {
        $fixes = [];
        for ($index = 0; $index < $count; ++$index) {
            $fixes[] = [
                'time' => 1_766_300_000_000 + (($second + $index) * 1000),
                'latitude' => self::LATITUDE,
                'longitude' => self::WEST + (($meters + ($speed * $index)) / self::METERS_PER_DEGREE),
                'speed' => $speed,
            ];
        }

        return $fixes;
    }

    /** @param array<string, string|int|list<string|int>> $query */
    protected function ranking(array $query = [], string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('GET', '/api/rankings', [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
            'query' => ['boatType' => 'windfoil', 'distance' => 100, ...$query],
        ]);
    }

    /**
     * The nickname and the speed of each line.
     *
     * @param array<string, string|int> $query
     *
     * @return list<array{string, float}>
     */
    protected function lines(array $query = []): array
    {
        /** @var array{entries: list<array{rank: int, nickname: string, speed: float|int}>} $ranking */
        $ranking = $this->ranking($query)->toArray();
        static::assertSame(
            array_keys($ranking['entries']),
            array_map(static fn(array $entry): int => $entry['rank'] - 1, $ranking['entries']),
        );

        return array_map(static fn(array $entry): array => [
            $entry['nickname'],
            round((float) $entry['speed'], precision: 2),
        ], $ranking['entries']);
    }
}
