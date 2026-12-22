<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\FakeOidcProvider;
use App\Tests\Support\RankingTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class SpeedSessionRankedTest extends RankingTestCase
{
    /** 5 m/s and 8 m/s, in knots. */
    private const float SLOW = 9.72;
    private const float FAST = 15.55;

    public function testASessionTakenOutLeavesTheRankings(): void
    {
        $fixes = self::sail(100, 5, 41);
        $this->upload(['best100m' => 40, 'fixes' => self::sail(100, 8, 41)]);
        $this->upload(['best100m' => 18.2, 'fixes' => $fixes], self::SECOND);

        $this->rank(ranked: false);
        static::assertResponseStatusCodeSame(200);
        static::assertJsonContains(['@id' => '/api/speed_sessions/' . self::FIRST, 'ranked' => false]);

        // The next best session of the sailor takes its place.
        static::assertSame([['Camille', 18.2]], $this->lines());
        static::assertSame([['Camille', self::SLOW]], $this->lines(['area' => $this->areaId]));

        // The phone can send it again: it stays out.
        $this->upload();
        $this->read();
        static::assertJsonContains(['totalItems' => 2]);
        static::assertSame([['Camille', 18.2]], $this->lines());

        $this->rank(ranked: true);
        static::assertSame([['Camille', 40.0]], $this->lines());
        static::assertSame([['Camille', self::FAST]], $this->lines(['area' => $this->areaId]));
    }

    public function testAnImportedSessionCountsAtOnceAndCanBeTakenOut(): void
    {
        $this->upload(['source' => 'file']);

        static::assertSame([['Camille', 21.4]], $this->lines());
        static::assertStringNotContainsString('source', $this->ranking()->getContent());

        $this->rank(ranked: false);
        static::assertSame([], $this->lines());
    }

    public function testTheSessionOfAnotherSailorCannotBeTakenOut(): void
    {
        $this->upload();

        $this->rank(ranked: false, subject: self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);
        $this->rank(ranked: false, id: self::SECOND);
        static::assertResponseStatusCodeSame(404);

        static::assertCount(1, $this->lines());
    }

    public function testNothingElseOfASessionCanChange(): void
    {
        $this->upload();

        static::createClient()->request('PATCH', '/api/speed_sessions/' . self::FIRST, [
            'auth_bearer' => FakeOidcProvider::accessToken(self::CAMILLE),
            'headers' => ['Content-Type' => 'application/merge-patch+json'],
            'json' => ['ranked' => true, 'best100m' => 99, 'boatType' => 'kitefoil'],
        ]);

        static::assertSame([['Camille', 21.4]], $this->lines());
    }
}
