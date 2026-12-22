<?php

declare(strict_types=1);

namespace App\Tests\Unit\Speed;

use App\Speed\BestSpeedCalculator;
use App\Speed\BestSpeeds;
use App\Speed\Run;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** @phpstan-type Fix array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null} */
#[CoversClass(BestSpeedCalculator::class)]
#[CoversClass(BestSpeeds::class)]
#[CoversClass(Run::class)]
final class BestSpeedCalculatorTest extends TestCase
{
    private const int START = 1_766_300_000_000;
    private const float MS_TO_KN = 3600 / 1852;

    /**
     * The mobile app runs the same file (`mobile/src/speed/__tests__/shared-tracks-test.ts`).
     *
     * @param list<float|null> $bests
     * @param list<array{int, float|int}> $points
     */
    #[DataProvider('sharedTracks')]
    public function testItGivesTheSameBestsAsTheMobileApp(array $bests, array $points): void
    {
        $fixes = array_map(static fn(array $point): array => self::fix($point[0], (float) $point[1]), $points);

        $actual = self::toList(new BestSpeedCalculator()->calculate($fixes));

        foreach ($bests as $index => $expected) {
            if (null === $expected) {
                static::assertNull($actual[$index]);
                continue;
            }

            static::assertEqualsWithDelta($expected, $actual[$index], 0.002);
        }
    }

    /** @return iterable<string, array{list<float|null>, list<array{int, float|int}>}> */
    public static function sharedTracks(): iterable
    {
        /** @var list<array{name: string, bests: list<float|null>, points: list<array{int, float|int}>}> $tracks */
        $tracks = json_decode(
            (string) file_get_contents(__DIR__ . '/../../Fixtures/best-speeds.json'),
            associative: true,
            flags: \JSON_THROW_ON_ERROR,
        );
        foreach ($tracks as $track) {
            yield $track['name'] => [$track['bests'], $track['points']];
        }
    }

    /** The calculation skips most of the stretches: it must still find the best of them all. */
    public function testItIsExact(): void
    {
        mt_srand(6);
        for ($round = 0; $round < 40; ++$round) {
            $fixes = [];
            $time = self::START;
            for ($index = 0; $index < 150; ++$index) {
                $time += mt_rand(500, max: 9_000);
                $fixes[] = self::fix($time, mt_rand(0, max: 12_000) / 1000);
            }

            $expected = array_map(static fn(int $meters): ?float => self::bruteForce($fixes, $meters), [
                100,
                500,
                1000,
                1852,
            ]);
            static::assertEqualsWithDelta(
                $expected,
                self::toList(new BestSpeedCalculator()->calculate($fixes)),
                0.000_001,
            );
        }
    }

    public function testADistanceThatIsNotCoveredHasNoBest(): void
    {
        $calculator = new BestSpeedCalculator();

        static::assertEquals(new BestSpeeds(), $calculator->calculate([]));
        static::assertEquals(new BestSpeeds(), $calculator->calculate(self::everySecond(5.0, 20)));
        static::assertEquals(new BestSpeeds(), $calculator->calculate(self::everySecond(0.0, 600)));

        $bests = $calculator->calculate(self::everySecond(5.0, 21));
        static::assertEqualsWithDelta(5 * self::MS_TO_KN, $bests->best100m, 0.000_001);
        static::assertNull($bests->best500m);
    }

    public function testARunStopsAtAPointOutside(): void
    {
        $fixes = self::everySecond(5.0, 41);
        $inside = array_fill_keys(range(0, end: 40), value: true);
        $calculator = new BestSpeedCalculator();
        static::assertNotNull($calculator->calculate($fixes, $inside)->best100m);

        // 95 m, one point outside, then 95 m.
        unset($inside[20]);
        static::assertEquals(new BestSpeeds(), $calculator->calculate($fixes, $inside));
        static::assertEquals(new BestSpeeds(), $calculator->calculate($fixes, []));
    }

    public function testAFasterRunOutsideIsIgnored(): void
    {
        $fixes = [...self::everySecond(5.0, 30), ...self::everySecond(10.0, 30, 30)];

        $bests = new BestSpeedCalculator()->calculate($fixes, array_fill_keys(range(0, end: 29), value: true));

        static::assertEqualsWithDelta(5 * self::MS_TO_KN, $bests->best100m, 0.000_001);
    }

    /** @return list<Fix> */
    private static function everySecond(float $speed, int $count, int $start = 0): array
    {
        $fixes = [];
        for ($index = 0; $index < $count; ++$index) {
            $fixes[] = self::fix(self::START + (($start + $index) * 1000), $speed);
        }

        return $fixes;
    }

    /** @return Fix */
    private static function fix(int $time, float $speed): array
    {
        return ['time' => $time, 'latitude' => 49.86, 'longitude' => 4.6, 'speed' => $speed, 'accuracy' => null];
    }

    /**
     * The definition of ADR 0007, as written. The points never have a gap.
     *
     * @param list<Fix> $fixes
     */
    private static function bruteForce(array $fixes, int $minimum): ?float
    {
        $best = null;
        foreach ($fixes as $first => $start) {
            $meters = 0.0;
            $previous = $start;
            foreach (\array_slice($fixes, $first + 1) as $fix) {
                $meters += (($previous['speed'] + $fix['speed']) / 2) * (($fix['time'] - $previous['time']) / 1000);
                $previous = $fix;
                if ($meters >= $minimum) {
                    $best = max($best ?? 0.0, ($meters / ($fix['time'] - $start['time'])) * 1000 * self::MS_TO_KN);
                }
            }
        }

        return $best;
    }

    /** @return list<float|null> */
    private static function toList(BestSpeeds $bests): array
    {
        return [$bests->best100m, $bests->best500m, $bests->best1000m, $bests->best1nm];
    }
}
