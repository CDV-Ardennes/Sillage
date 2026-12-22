<?php

declare(strict_types=1);

namespace App\Speed;

/** The best average speeds over the reference distances, in knots. Null: the distance wasn't covered. */
final readonly class BestSpeeds
{
    public function __construct(
        public ?float $best100m = null,
        public ?float $best500m = null,
        public ?float $best1000m = null,
        public ?float $best1nm = null,
    ) {}
}
