<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\RankingTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class AreaRankingTest extends RankingTestCase
{
    /** 5 m/s and 8 m/s, in knots. */
    private const float SLOW = 9.72;
    private const float FAST = 15.55;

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

    public function testARunWhereTwoAreasOverlapCountsInBoth(): void
    {
        // The two areas share about 715 m, from 715 m to 1,430 m.
        $overlapping = $this->createArea(self::WEST + 0.01, self::WEST + 0.03);
        // 200 m inside the two areas.
        $this->upload(['fixes' => self::sail(900, 5, 41)]);
        // 232 m inside the first area, of which about 20 m are also inside the other one.
        $this->upload(['fixes' => self::sail(500, 8, 30)], self::SECOND, self::DOMINIQUE);

        static::assertSame(
            [['Dominique', self::FAST], ['Camille', self::SLOW]],
            $this->lines(['area' => $this->areaId]),
        );
        static::assertSame([['Camille', self::SLOW]], $this->lines(['area' => $overlapping]));
    }

    public function testASessionThatNeverEntersTheAreaIsNotInItsRanking(): void
    {
        $this->upload(['fixes' => self::sail(5_000, 5, 41)]);

        static::assertSame([], $this->lines(['area' => $this->areaId]));
    }
}
