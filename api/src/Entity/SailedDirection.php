<?php

declare(strict_types=1);

namespace App\Entity;

/** The direction of a run on a course. For a round trip, it is the direction of the first half. */
enum SailedDirection: string
{
    case StartToFinish = 'start_to_finish';
    case FinishToStart = 'finish_to_start';
}
