<?php

declare(strict_types=1);

namespace App\Entity;

/** Where the points of a session come from. The mobile app has the same codes. */
enum SessionSource: string
{
    /** Measured by the phone. */
    case Phone = 'phone';
    /** Imported from a file of a watch (ADR 0027). */
    case File = 'file';
    /** Sent by Garmin (ADR 0028). */
    case Garmin = 'garmin';
}
