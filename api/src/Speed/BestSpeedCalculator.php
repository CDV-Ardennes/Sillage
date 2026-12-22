<?php

declare(strict_types=1);

namespace App\Speed;

/**
 * The best average speeds of a track, with the definition of ADR 0007. The mobile app has the same calculation in
 * `mobile/src/speed/best.ts`: `tests/Fixtures/best-speeds.json` checks both.
 *
 * The best over a distance D is the highest `distance / duration` of the stretches that cover at least D without a
 * gap. The distance is the integral of the Doppler speed, not the distance between positions.
 */
final readonly class BestSpeedCalculator
{
    /** Two points further apart than this, in milliseconds, don't belong to the same run. */
    private const int MAX_GAP_MS = 10_000;

    private const float MS_TO_KN = 3600 / 1852;

    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes in time
     *                                                                                                      order
     * @param array<int, true>|null $inside the indexes of the points that count: a run stops at any other point. Null: they
     *                                      all count.
     */
    public function calculate(array $fixes, ?array $inside = null): BestSpeeds
    {
        /** @var array<int, float> $bests by distance, in m/s */
        $bests = [];
        foreach (self::splitIntoRuns($fixes, $inside) as $run) {
            foreach (ReferenceDistance::cases() as $distance) {
                $speed = $run->fastestStretch($distance->value);
                $bests[$distance->value] = max($bests[$distance->value] ?? 0.0, $speed);
            }
        }

        return new BestSpeeds(
            self::toKnots($bests[ReferenceDistance::M100->value] ?? 0.0),
            self::toKnots($bests[ReferenceDistance::M500->value] ?? 0.0),
            self::toKnots($bests[ReferenceDistance::M1000->value] ?? 0.0),
            self::toKnots($bests[ReferenceDistance::NauticalMile->value] ?? 0.0),
        );
    }

    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes
     * @param array<int, true>|null $inside
     *
     * @return list<Run>
     */
    private static function splitIntoRuns(array $fixes, ?array $inside): array
    {
        $runs = [];
        $run = [];
        $previous = 0;
        foreach ($fixes as $index => $fix) {
            $counts = null === $inside || \array_key_exists($index, $inside);
            if ([] !== $run && (!$counts || ($fix['time'] - $previous) > self::MAX_GAP_MS)) {
                $runs[] = new Run($run);
                $run = [];
            }

            if ($counts) {
                $run[] = $fix;
                $previous = $fix['time'];
            }
        }

        return [] === $run ? $runs : [...$runs, new Run($run)];
    }

    private static function toKnots(float $speed): ?float
    {
        return $speed > 0.0 ? $speed * self::MS_TO_KN : null;
    }
}
