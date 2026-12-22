<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\Course;
use App\Entity\CourseDirection;
use App\Entity\SailedDirection;
use Symfony\Contracts\HttpClient\ResponseInterface;

/** Sends requests to /api/course_rankings and /api/course_times. Each test has a course of 200 m of its own. */
abstract class CourseTestCase extends RankingTestCase
{
    private const string COURSE_NAME = 'Course of the tests';

    /** At the latitude of the course. */
    private const float METERS_PER_DEGREE = 71_555;

    protected string $courseId;

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->courseId = $this->createCourse();
    }

    #[\Override]
    protected function tearDown(): void
    {
        self::entityManager()
            ->createQueryBuilder()
            ->delete(Course::class, 'c')
            ->where('c.name = :name')
            ->setParameter('name', self::COURSE_NAME)
            ->getQuery()
            ->execute();
        parent::tearDown();
    }

    /** @param float $start in meters, from the west side of the area */
    protected function createCourse(CourseDirection $direction = CourseDirection::Any, float $start = 100): string
    {
        $course = new Course(self::COURSE_NAME, self::line($start), self::line($start + 200), $direction);
        $entityManager = self::entityManager();
        $entityManager->persist($course);
        $entityManager->flush();

        return $course->id->toRfc4122();
    }

    /** @return array{type: 'LineString', coordinates: list<array{float, float}>} */
    protected static function line(float $meters): array
    {
        $longitude = self::WEST + ($meters / self::METERS_PER_DEGREE);

        return [
            'type' => 'LineString',
            'coordinates' => [
                [$longitude, self::LATITUDE - 0.001],
                [$longitude, self::LATITUDE + 0.001],
            ],
        ];
    }

    /**
     * The whole course, in the given number of seconds. The boat sails 50 m before the first line, and after the last
     * one.
     *
     * @return list<array{time: int, latitude: float, longitude: float, speed: float}>
     */
    protected static function sailCourse(
        int $seconds,
        SailedDirection $direction = SailedDirection::StartToFinish,
        int $second = 0,
    ): array {
        $speed = 200 / $seconds;
        $fixes = self::sail(50, $speed, (int) ceil(300 / $speed) + 1, $second);
        if (SailedDirection::StartToFinish === $direction) {
            return $fixes;
        }

        $positions = array_reverse(array_column($fixes, 'longitude'));

        return array_map(
            static fn(array $fix, float $longitude): array => [...$fix, 'longitude' => $longitude],
            $fixes,
            $positions,
        );
    }

    /** @param array<string, string|list<string>> $query */
    protected function courseRanking(array $query = [], string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('GET', '/api/course_rankings', [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
            'query' => ['course' => $this->courseId, 'boatType' => 'windfoil', ...$query],
        ]);
    }

    /**
     * The nickname and the time of each line, in milliseconds.
     *
     * @param array<string, string> $query
     *
     * @return list<array{string, int}>
     */
    protected function times(array $query = []): array
    {
        /** @var array{entries: list<array{rank: int, nickname: string, time: int}>} $ranking */
        $ranking = $this->courseRanking($query)->toArray();
        static::assertSame(
            array_keys($ranking['entries']),
            array_map(static fn(array $entry): int => $entry['rank'] - 1, $ranking['entries']),
        );

        return array_map(static fn(array $entry): array => [$entry['nickname'], $entry['time']], $ranking['entries']);
    }
}
