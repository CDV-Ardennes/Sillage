<?php

declare(strict_types=1);

namespace App\Course;

/**
 * Follows the runs of a session along one route (ADR 0025). For each line of the route, it keeps the run that started
 * last among those that crossed the lines up to this one.
 */
final class RunTracker
{
    /** @var array<int, Run> by position in the route */
    private array $runs = [];

    public function __construct(
        private readonly Route $route,
    ) {}

    /**
     * A line crossed out of its turn changes nothing.
     *
     * @return CourseTime|null the run that this crossing ends, when all its times are known
     */
    public function cross(Crossing $crossing): ?CourseTime
    {
        $finish = \count($this->route->lines) - 1;
        $finished = null;
        // From the last position: a round trip has the same line twice, and one crossing can't count for both.
        foreach (array_reverse(array_keys($this->route->lines, $crossing->line, strict: true)) as $position) {
            if (0 === $position) {
                $this->runs[0] = new Run($crossing);

                continue;
            }

            $run = $this->runs[$position - 1] ?? null;
            if (null === $run) {
                continue;
            }

            if ($position === $finish) {
                $finished = CourseTime::of($run, $crossing, $this->route->direction);
                $this->forget($run);

                continue;
            }

            $next = $run->cross($crossing);
            if ($next->replaces($this->runs[$position] ?? null)) {
                $this->runs[$position] = $next;
            }
        }

        return $finished;
    }

    /** A run ends at the next crossing of the last line, even without a known time. */
    private function forget(Run $finished): void
    {
        $this->runs = array_filter($this->runs, static fn(Run $run): bool => $run->start !== $finished->start);
    }
}
