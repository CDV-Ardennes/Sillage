<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Course\CourseTime;
use App\Entity\BoatType;
use App\Entity\SailedDirection;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Repository\SpeedSessionCourseTimeRepository;
use App\Tests\Support\CourseTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;

#[CoversNothing]
final class CourseRankingTest extends CourseTestCase
{
    private const string THIRD = '019b4622-6a00-7000-8000-000000000003';

    public function testEachSailorHasOneLineWithTheirBestTime(): void
    {
        $this->upload(['fixes' => self::sailCourse(50)]);
        $this->upload(['fixes' => self::sailCourse(40)], self::SECOND);
        $this->upload(['fixes' => self::sailCourse(45)], self::THIRD, self::DOMINIQUE);

        static::assertSame([['Camille', 40_000], ['Dominique', 45_000]], $this->times());
    }

    public function testALineOnlyHasTheRankTheNicknameTheTimeTheDayTheDirectionAndTheClub(): void
    {
        // 23:30 UTC is the next day in France.
        $this->upload([
            'startedAt' => '2025-12-21T23:30:00Z',
            'endedAt' => '2025-12-22T00:30:00Z',
            'fixes' => self::sailCourse(40, SailedDirection::FinishToStart),
        ], subject: self::DOMINIQUE);

        static::assertSame(
            [
                '@context' => '/api/contexts/CourseRanking',
                '@id' => '/api/course_rankings',
                '@type' => 'CourseRanking',
                'entries' => [
                    [
                        '@type' => 'CourseRankingEntry',
                        'rank' => 1,
                        'nickname' => 'Dominique',
                        'time' => 40_000,
                        'date' => '2025-12-22',
                        'direction' => 'finish_to_start',
                        'club' => null,
                    ],
                ],
                'me' => null,
            ],
            $this->courseRanking()->toArray(),
        );
    }

    public function testTheCourseAndTheBoatTypeAreFiltered(): void
    {
        $this->upload(['fixes' => self::sailCourse(40)]);
        $this->upload(['boatType' => 'kitefoil', 'fixes' => self::sailCourse(30)], self::SECOND);

        static::assertSame([['Camille', 40_000]], $this->times());
        static::assertSame([['Camille', 30_000]], $this->times(['boatType' => 'kitefoil']));
        static::assertSame([], $this->times(['course' => $this->createCourse(start: 5_000)]));
    }

    public function testASessionWithoutACompleteRunIsNotRanked(): void
    {
        // The start line only, then the two lines with a gap of 11 s at the last one.
        $this->upload(['fixes' => self::sail(50, 5, 20)]);
        $this->upload(['fixes' => [...self::sail(50, 5, 45), ...self::sail(320, 5, 5, 55)]], self::SECOND);

        static::assertSame([], $this->times());
    }

    public function testTheOlderSessionComesFirstWhenTheTimesAreEqual(): void
    {
        $fixes = self::sailCourse(40);
        $this->upload(['startedAt' => '2025-12-21T07:00:00Z', 'fixes' => $fixes]);
        $this->upload(['startedAt' => '2025-12-20T07:00:00Z', 'fixes' => $fixes], self::SECOND, self::DOMINIQUE);

        static::assertSame([['Dominique', 40_000], ['Camille', 40_000]], $this->times());
    }

    public function testASessionTakenOutLeavesTheCourse(): void
    {
        $this->upload(['fixes' => self::sailCourse(40)]);
        $this->upload(['fixes' => self::sailCourse(50)], self::SECOND);

        $this->rank(ranked: false);
        static::assertSame([['Camille', 50_000]], $this->times());

        $this->rank(ranked: true);
        static::assertSame([['Camille', 40_000]], $this->times());
    }

    public function testASailorBeyondTheFirst100SeesTheirRank(): void
    {
        $courseTimes = static::getContainer()->get(SpeedSessionCourseTimeRepository::class);
        static::assertInstanceOf(SpeedSessionCourseTimeRepository::class, $courseTimes);
        $entityManager = self::entityManager();
        $start = new \DateTimeImmutable('2025-12-20T10:00:00Z');
        $ids = [];
        for ($number = 1; $number <= 101; ++$number) {
            $user = new User('crowd-' . $number, 'Voileux ' . $number);
            $entityManager->persist($user);
            $ids[$number] = new UuidV7();
            $entityManager->persist(
                new SpeedSession($ids[$number], $user, BoatType::Windfoil, $start, $start, null, null, null, null, []),
            );
        }

        $entityManager->flush();
        foreach ($ids as $number => $id) {
            $time = new CourseTime(10_000 + $number, SailedDirection::StartToFinish);
            $courseTimes->save($id, Uuid::fromString($this->courseId), $time);
        }

        $this->upload(['fixes' => self::sailCourse(40)]);

        /** @var array{entries: list<array{nickname: string}>, me: array{rank: int, nickname: string, time: int}} $ranking */
        $ranking = $this->courseRanking()->toArray();
        static::assertCount(100, $ranking['entries']);
        static::assertNotContains('Camille', array_column($ranking['entries'], 'nickname'));
        static::assertSame([102, 'Camille', 40_000], [
            $ranking['me']['rank'],
            $ranking['me']['nickname'],
            $ranking['me']['time'],
        ]);
    }
}
