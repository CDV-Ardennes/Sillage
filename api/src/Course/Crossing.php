<?php

declare(strict_types=1);

namespace App\Course;

use App\Speed\BestSpeedCalculator;

/** The boat crosses one of the lines of a course. */
final readonly class Crossing
{
    public function __construct(
        /** The position of the line in the course: 0 is the start line. */
        public int $line,
        /** In milliseconds since epoch. Null: the points around the line are too far apart to know it. */
        public ?float $time,
    ) {}

    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes
     * @param list<Line> $lines
     *
     * @return list<self> in time order
     */
    public static function findAll(array $fixes, array $lines): array
    {
        $crossings = [];
        $previous = null;
        foreach ($fixes as $fix) {
            $from = $previous ?? $fix;
            $previous = $fix;
            $shares = array_filter(
                array_map(static fn(Line $line): ?float => $line->crossedAt($from, $fix), $lines),
                static fn(?float $share): bool => null !== $share,
            );
            if ([] === $shares) {
                continue;
            }

            // Several lines can be between the two points.
            asort($shares);
            $duration = $fix['time'] - $from['time'];
            foreach ($shares as $line => $share) {
                $crossings[] = new self(
                    line: $line,
                    time: $duration > BestSpeedCalculator::MAX_GAP_MS ? null : $from['time'] + ($share * $duration),
                );
            }
        }

        return $crossings;
    }
}
