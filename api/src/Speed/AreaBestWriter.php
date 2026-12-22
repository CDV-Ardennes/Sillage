<?php

declare(strict_types=1);

namespace App\Speed;

use App\Entity\SpeedSession;
use App\Repository\SpeedSessionAreaBestRepository;

/**
 * Computes the best speeds of a saved session in each record area that it crosses, and saves them (ADR 0023). A run
 * stops when a point is outside the area. The best speeds of the phone can't be used: they may come from outside.
 */
final readonly class AreaBestWriter
{
    public function __construct(
        private SpeedSessionAreaBestRepository $areaBests,
        private BestSpeedCalculator $calculator,
    ) {}

    public function write(SpeedSession $session): void
    {
        // The points of the track are those of the session, in the same order.
        foreach ($this->areaBests->findPointsInside($session->id) as $areaId => $inside) {
            $this->areaBests->save($session->id, $areaId, $this->calculator->calculate($session->fixes, $inside));
        }
    }
}
