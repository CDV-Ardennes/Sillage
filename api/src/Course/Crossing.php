<?php

declare(strict_types=1);

namespace App\Course;

use App\Speed\BestSpeedCalculator;

/** The boat crosses one of the two lines of a course. */
final readonly class Crossing
{
    public function __construct(
        public bool $isStartLine,
        /** In milliseconds since epoch. Null: the points around the line are too far apart to know it. */
        public ?float $time,
    ) {}

    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes
     *
     * @return list<self> in time order
     */
    public static function findAll(array $fixes, Line $start, Line $finish): array
    {
        $crossings = [];
        $previous = null;
        foreach ($fixes as $fix) {
            $from = $previous ?? $fix;
            $previous = $fix;
            $shares = array_filter(
                ['start' => $start->crossedAt($from, $fix), 'finish' => $finish->crossedAt($from, $fix)],
                static fn(?float $share): bool => null !== $share,
            );
            if ([] === $shares) {
                continue;
            }

            // Both lines can be between the two points.
            asort($shares);
            $duration = $fix['time'] - $from['time'];
            foreach ($shares as $line => $share) {
                $crossings[] = new self(
                    isStartLine: 'start' === $line,
                    time: $duration > BestSpeedCalculator::MAX_GAP_MS ? null : $from['time'] + ($share * $duration),
                );
            }
        }

        return $crossings;
    }
}
