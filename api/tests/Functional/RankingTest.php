<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\BoatType;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Tests\Support\RankingTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\Uid\UuidV7;

#[CoversNothing]
final class RankingTest extends RankingTestCase
{
    private const string THIRD = '019b4622-6a00-7000-8000-000000000003';

    /** 5 m/s and 8 m/s, in knots. */
    private const float SLOW = 9.72;
    private const float FAST = 15.55;

    public function testEachSailorHasOneLineWithTheirBestSpeed(): void
    {
        $this->upload(['best100m' => 18.2]);
        $this->upload(['best100m' => 21.4], self::SECOND);
        $this->upload(['best100m' => 20.0], self::THIRD, self::DOMINIQUE);

        static::assertSame([['Camille', 21.4], ['Dominique', 20.0]], $this->lines());
    }

    public function testALineOnlyHasTheRankTheNicknameTheSpeedTheDayAndTheClub(): void
    {
        // 23:30 UTC is the next day in France.
        $this->upload([
            'startedAt' => '2025-12-21T23:30:00Z',
            'endedAt' => '2025-12-22T00:30:00Z',
        ], subject: self::DOMINIQUE);

        $ranking = $this->ranking()->toArray();

        static::assertSame(
            [
                '@context' => '/api/contexts/Ranking',
                '@id' => '/api/rankings',
                '@type' => 'Ranking',
                'entries' => [
                    [
                        '@type' => 'RankingEntry',
                        'rank' => 1,
                        'nickname' => 'Dominique',
                        'speed' => 21.4,
                        'date' => '2025-12-22',
                        'club' => null,
                    ],
                ],
                'me' => null,
            ],
            $ranking,
        );
    }

    public function testTheBoatTypeAndTheDistanceAreFiltered(): void
    {
        $this->upload();
        $this->upload(['boatType' => 'kitefoil', 'best100m' => 30], self::SECOND);

        static::assertSame([['Camille', 21.4]], $this->lines());
        static::assertSame([['Camille', 30.0]], $this->lines(['boatType' => 'kitefoil']));
        static::assertSame([['Camille', 19.8]], $this->lines(['distance' => 500]));
        static::assertSame([['Camille', 18.25]], $this->lines(['distance' => 1000]));
        // This distance wasn't covered.
        static::assertSame([], $this->lines(['distance' => 1852]));
    }

    public function testTheOlderSessionComesFirstWhenTheSpeedsAreEqual(): void
    {
        $this->upload(['startedAt' => '2025-12-21T07:00:00Z']);
        $this->upload(['startedAt' => '2025-12-20T07:00:00Z'], self::SECOND, self::DOMINIQUE);

        static::assertSame([['Dominique', 21.4], ['Camille', 21.4]], $this->lines());
    }

    public function testASailorBeyondTheFirst100SeesTheirRank(): void
    {
        $entityManager = self::entityManager();
        for ($number = 1; $number <= 101; ++$number) {
            $user = new User('crowd-' . $number, 'Marin ' . $number);
            $entityManager->persist($user);
            $entityManager->persist(
                new SpeedSession(
                    new UuidV7(),
                    $user,
                    BoatType::Windfoil,
                    new \DateTimeImmutable('2025-12-20T10:00:00Z'),
                    new \DateTimeImmutable('2025-12-20T11:00:00Z'),
                    20.0 + $number,
                    null,
                    null,
                    null,
                    [],
                ),
            );
        }

        $entityManager->flush();
        $this->upload(['best100m' => 12.5]);

        /** @var array{entries: list<array{nickname: string}>, me: array{rank: int, nickname: string}} $ranking */
        $ranking = $this->ranking()->toArray();

        static::assertCount(100, $ranking['entries']);
        static::assertNotContains('Camille', array_column($ranking['entries'], 'nickname'));
        static::assertSame(102, $ranking['me']['rank']);
        static::assertSame('Camille', $ranking['me']['nickname']);
    }

    public function testTheLineOfTheSailorIsAlsoGivenWhenItIsInTheList(): void
    {
        $this->upload();
        $this->upload(['best100m' => 25], self::SECOND, self::DOMINIQUE);

        $this->ranking();

        static::assertJsonContains(['me' => ['rank' => 2, 'nickname' => 'Camille', 'speed' => 21.4]]);
    }

    public function testAFasterRunOutsideTheAreaIsIgnored(): void
    {
        // 145 m inside at 5 m/s, then 232 m outside at 8 m/s.
        $this->upload([
            'best100m' => 15.55,
            'fixes' => [...self::sail(100, 5, 30), ...self::sail(3_000, 8, 30, 40)],
        ]);

        static::assertSame([['Camille', self::FAST]], $this->lines());
        static::assertSame([['Camille', self::SLOW]], $this->lines(['area' => $this->areaId]));
    }

    public function testARunPartlyOutsideTheAreaDoesNotCount(): void
    {
        // 200 m at 5 m/s, of which about 80 m are inside.
        $this->upload(['fixes' => self::sail(-120, 5, 41)]);
        static::assertSame([], $this->lines(['area' => $this->areaId]));
        static::assertCount(1, $this->lines());

        // About 120 m are inside.
        $this->upload(['fixes' => self::sail(-80, 5, 41)], self::SECOND);
        static::assertSame([['Camille', self::SLOW]], $this->lines(['area' => $this->areaId]));
    }

    public function testASessionThatNeverEntersTheAreaIsNotInItsRanking(): void
    {
        $this->upload(['fixes' => self::sail(5_000, 5, 41)]);

        static::assertSame([], $this->lines(['area' => $this->areaId]));
    }

    public function testDeletingTheProfileRemovesTheSailor(): void
    {
        $this->upload(['fixes' => self::sail(100, 5, 41)]);
        $this->upload(['fixes' => self::sail(100, 5, 41)], self::SECOND, self::DOMINIQUE);

        $this->send('DELETE', subject: self::DOMINIQUE);

        static::assertSame([['Camille', 21.4]], $this->lines());
        static::assertSame([['Camille', self::SLOW]], $this->lines(['area' => $this->areaId]));
    }
}
