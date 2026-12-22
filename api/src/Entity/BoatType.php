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
}
