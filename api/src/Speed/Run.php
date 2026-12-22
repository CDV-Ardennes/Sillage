<?php

declare(strict_types=1);

namespace App\Speed;

/** Points of a session without a gap between them. */
final readonly class Run
{
    /** @var list<float> the meters sailed since the start, for each point */
    private array $distances;

    /** @var list<int> in milliseconds */
    private array $times;

    /**
     * @param non-empty-list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes
     */
    public function __construct(array $fixes)
    {
        $distances = [];
        $meters = 0.0;
        $previous = $fixes[0];
        foreach ($fixes as $fix) {
            $meters += (($previous['speed'] + $fix['speed']) / 2) * (($fix['time'] - $previous['time']) / 1000);
            $distances[] = $meters;
            $previous = $fix;
        }

        $this->distances = $distances;
        $this->times = array_column($fixes, 'time');
    }

    /**
     * The highest average speed of the stretches that cover at least `$minimum` meters, in m/s. 0 without any.
     *
     * Testing each pair of points takes minutes for a day of slow drift. On a graph of the distance over the time, the
     * speed of a stretch is a slope, so only the starts of the lower convex hull can give the highest one. Each point
     * enters the hull once and leaves it once. The result is exact.
     */
    public function fastestStretch(int $minimum): float
    {
        $best = 0.0;
        /** @var list<int> $hull the starts that can still give the best, in time order */
        $hull = [];
        $first = 0;
        $next = 0;
        foreach ($this->distances as $end => $meters) {
            for (; $next < $end && ($meters - $this->distances[$next]) >= $minimum; ++$next) {
                $size = \count($hull);
                while (($size - $first) > 1 && $this->isAbove($hull[$size - 2], $hull[$size - 1], $next)) {
                    array_pop($hull);
                    --$size;
                }

                $hull[] = $next;
            }

            if ([] === $hull) {
                continue;
            }

            $first = $this->fastestStart($hull, $first, $end);
            $best = max($best, $this->speed($hull[$first], $end));
        }

        return $best;
    }

    /**
     * The index in the hull of the best start for this end. The starts before it are done: later, they can only give a
     * lower speed than the one found here.
     *
     * @param non-empty-list<int> $hull
     */
    private function fastestStart(array $hull, int $first, int $end): int
    {
        $last = \count($hull) - 1;
        while ($first < $last && $this->speed($hull[$first], $end) <= $this->speed($hull[$first + 1], $end)) {
            ++$first;
        }

        return $first;
    }

    /** The middle start isn't on the lower hull: one of the two others is always at least as good. */
    private function isAbove(int $before, int $middle, int $after): bool
    {
        return $this->speed($before, $middle) >= $this->speed($middle, $after);
    }

    /** In m/s. */
    private function speed(int $start, int $end): float
    {
        return (
            (($this->distances[$end] - $this->distances[$start]) / ($this->times[$end] - $this->times[$start])) * 1000
        );
    }
}
