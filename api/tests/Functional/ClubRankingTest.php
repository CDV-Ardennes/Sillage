<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\ClubTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

/** The filter "club" of the two rankings, and the club of each line. */
#[CoversNothing]
final class ClubRankingTest extends ClubTestCase
{
    /** Camille is faster than Dominique, everywhere, in the area and on the course. */
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->upload(['best100m' => 25.0, 'fixes' => self::sailCourse(25)]);
        $this->upload(['best100m' => 20.0, 'fixes' => self::sailCourse(40)], self::SECOND, self::DOMINIQUE);
    }

    public function testOnlyTheMembersAreRankedFromTheFirstRank(): void
    {
        // The session is older than the membership.
        $this->join($this->clubId, self::DOMINIQUE);

        static::assertSame([['Camille', 25.0], ['Dominique', 20.0]], $this->lines());
        // lines() and times() check that the ranks start at 1.
        static::assertSame([['Dominique', 20.0]], $this->lines(['club' => $this->clubId]));
        static::assertSame([['Dominique', 9.72]], $this->lines(['club' => $this->clubId, 'area' => $this->areaId]));
        static::assertSame([['Dominique', 40_000]], $this->times(['club' => $this->clubId]));
    }

    public function testASailorWhoLeavesDisappearsAtOnce(): void
    {
        $this->join($this->clubId);
        $this->join($this->clubId, self::DOMINIQUE);
        static::assertCount(2, $this->lines(['club' => $this->clubId]));

        $this->leave();

        static::assertSame([['Dominique', 20.0]], $this->lines(['club' => $this->clubId]));
        static::assertSame([['Dominique', 40_000]], $this->times(['club' => $this->clubId]));
        static::assertCount(2, $this->lines());
    }

    public function testTheOwnLineIsTheOneInTheClub(): void
    {
        $this->join($this->clubId, self::DOMINIQUE);
        $query = ['club' => $this->clubId];

        static::assertNull($this->ranking($query)->toArray()['me'] ?? null);
        static::assertNull($this->courseRanking($query)->toArray()['me'] ?? null);

        $this->ranking($query, self::DOMINIQUE);
        static::assertJsonContains(['me' => ['rank' => 1, 'nickname' => 'Dominique']]);
        $this->courseRanking($query, self::DOMINIQUE);
        static::assertJsonContains(['me' => ['rank' => 1, 'nickname' => 'Dominique']]);
    }

    public function testEachLineHasTheNameOfTheClub(): void
    {
        $this->join($this->clubId, self::DOMINIQUE);

        foreach ([$this->ranking(), $this->courseRanking()] as $response) {
            /** @var array{entries: list<array{club: string|null}>} $ranking */
            $ranking = $response->toArray();
            static::assertSame([null, self::CLUB_NAME], array_column($ranking['entries'], 'club'));
        }
    }
}
