<?php

declare(strict_types=1);

namespace App\Speed;

/** The distances of the best average speeds, in meters (ADR 0007). */
enum ReferenceDistance: int
{
    case M100 = 100;
    case M500 = 500;
    case M1000 = 1000;
    case NauticalMile = 1852;

    /** What the API accepts in a query. */
    public const array METERS = [
        self::M100->value,
        self::M500->value,
        self::M1000->value,
        self::NauticalMile->value,
    ];

    /** The column of the best speed, in speed_session and in speed_session_area_best. */
    public function column(): string
    {
        return match ($this) {
            self::M100 => 'best_100m',
            self::M500 => 'best_500m',
            self::M1000 => 'best_1000m',
            self::NauticalMile => 'best_1nm',
        };
    }
}
