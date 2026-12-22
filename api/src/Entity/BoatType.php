<?php

declare(strict_types=1);

namespace App\Entity;

/** The kinds of boat of a session. The mobile app has the same codes, with their French labels. */
enum BoatType: string
{
    case Windsurf = 'windsurf';
    case Windfoil = 'windfoil';
    case Kitesurf = 'kitesurf';
    case Kitefoil = 'kitefoil';
    case Wingfoil = 'wingfoil';
    case DinghySingle = 'dinghy_single';
    case DinghyDouble = 'dinghy_double';
    case Catamaran = 'catamaran';
    case Sportsboat = 'sportsboat';
    case Offshore = 'offshore';
    case Other = 'other';

    /** The codes of the types that have rankings. "Other" mixes boats that can't be compared (ADR 0023). */
    public const array RANKED = [
        self::Windsurf->value,
        self::Windfoil->value,
        self::Kitesurf->value,
        self::Kitefoil->value,
        self::Wingfoil->value,
        self::DinghySingle->value,
        self::DinghyDouble->value,
        self::Catamaran->value,
        self::Sportsboat->value,
        self::Offshore->value,
    ];
}
