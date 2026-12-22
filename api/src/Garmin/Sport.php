<?php

declare(strict_types=1);

namespace App\Garmin;

/** The types of activity that can be imported. The mobile app has the same codes. */
enum Sport: string
{
    case Sailing = 'sailing';
    case Windsurfing = 'windsurfing';
    case Kitesurfing = 'kitesurfing';
    /** The older watches have a single type for the two. */
    case WindKiteSurfing = 'wind_kite_surfing';
    /** The type of a watch without a sailing profile. */
    case Other = 'other';
}
