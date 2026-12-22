<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\ApiResource\CourseTimeListItem;
use App\Entity\CourseDirection;
use App\Entity\SailedDirection;
use App\Tests\Support\CourseTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class CourseTimeTest extends CourseTestCase
{
    public function testTheTimesOfTheSailorComeWithTheirSessionAndCourse(): void
    {
        $this->upload(['fixes' => self::sailCourse(40)]);
        $this->upload(['fixes' => self::sailCourse(50)], self::SECOND, self::DOMINIQUE);

        $times = $this->ownTimes();

        static::assertMatchesResourceCollectionJsonSchema(CourseTimeListItem::class);
        static::assertCount(1, $times);
        unset($times[0]['@id']);
        static::assertSame(
            [
                '@type' => 'CourseTime',
                'sessionId' => self::FIRST,
                'courseId' => $this->courseId,
                'courseName' => 'Course of the tests',
                'time' => 40_000,
                'direction' => 'start_to_finish',
            ],
            $times[0],
        );
    }

    public function testASessionHasATimeOnEachCourseThatItCompletes(): void
    {
        $oneWay = $this->createCourse(CourseDirection::OneWay);
        $this->createCourse(CourseDirection::RoundTrip);
        $this->createCourse(start: 5_000);

        $this->upload(['fixes' => self::sailCourse(40)]);
        $this->upload([
            'startedAt' => '2025-12-20T06:53:20Z',
            'fixes' => self::sailCourse(50, SailedDirection::FinishToStart),
        ], self::SECOND);

        $times = array_map(static fn(array $time): array => [
            $time['sessionId'],
            $time['courseId'],
            $time['time'],
        ], $this->ownTimes());
        static::assertCount(3, $times);
        static::assertContains([self::FIRST, $this->courseId, 40_000], $times);
        static::assertContains([self::FIRST, $oneWay, 40_000], $times);
        // The newest session is first.
        static::assertSame([self::SECOND, $this->courseId, 50_000], $times[2]);
    }

    public function testARoundTripIsTimed(): void
    {
        $roundTrip = $this->createCourse(CourseDirection::RoundTrip);
        // The points before and after the turn are at the same place: 10 s from a line to the turn and back, twice.
        $this->upload(['fixes' => [
            ...self::sailCourse(40),
            ...self::sailCourse(40, SailedDirection::FinishToStart, second: 61),
        ]]);

        static::assertSame([['Camille', 101_000]], $this->times(['course' => $roundTrip]));
    }

    public function testASessionTakenOutKeepsItsTimeForTheSailor(): void
    {
        $this->upload(['fixes' => self::sailCourse(40)]);
        $this->rank(ranked: false);

        static::assertCount(1, $this->ownTimes());
    }

    public function testAPersonWithoutAProfileHasNoTimes(): void
    {
        static::createClient()->request('GET', '/api/course_times', [
            'auth_bearer' => FakeOidcProvider::accessToken('nobody'),
        ]);

        static::assertResponseStatusCodeSame(404);
    }

    public function testATokenIsNeeded(): void
    {
        static::createClient()->request('GET', '/api/course_times');

        static::assertResponseStatusCodeSame(401);
    }

    /** @return list<array<string, string|int>> */
    private function ownTimes(): array
    {
        $response = static::createClient()->request('GET', '/api/course_times', [
            'auth_bearer' => FakeOidcProvider::accessToken(self::CAMILLE),
        ]);
        static::assertResponseIsSuccessful();
        /** @var array{member: list<array<string, string|int>>} $collection */
        $collection = $response->toArray();

        return $collection['member'];
    }
}
