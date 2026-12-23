<?php

declare(strict_types=1);

namespace App\Course;

/** A run that isn't finished: its crossing of the first line, then those of the next lines (ADR 0025). */
final readonly class Run
{
    public function __construct(
        public Crossing $start,
        /** @var list<Crossing> */
        public array $splits = [],
    ) {}

    public function cross(Crossing $crossing): self
    {
        return new self($this->start, [...$this->splits, $crossing]);
    }

    /** Whether this run takes the place of another one that waits for the same line. */
    public function replaces(?self $other): bool
    {
        return (
            null === $other
            // The runs come in the order of their starts: this one started later, so it is shorter.
            || $other->start !== $this->start
            // The same run crosses again a line whose time wasn't known. Otherwise, the first crossing counts.
            || !$other->hasKnownSplits() && $this->hasKnownSplits()
        );
    }

    public function hasKnownSplits(): bool
    {
        return array_all($this->splits, static fn(Crossing $split): bool => null !== $split->time);
    }
}
