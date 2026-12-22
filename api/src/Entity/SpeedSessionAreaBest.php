<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\SpeedSessionAreaBestRepository;
use Doctrine\ORM\Mapping as ORM;

/**
 * The best speeds of a session inside a record area, computed by the API (ADR 0023). There is one for each area that
 * the track crosses, even when no distance is covered inside. SpeedSessionAreaBestRepository writes them in SQL.
 */
#[ORM\Entity(repositoryClass: SpeedSessionAreaBestRepository::class, readOnly: true)]
class SpeedSessionAreaBest
{
    // @mago-expect lint:excessive-parameter-list - One parameter per column.
    public function __construct(
        #[ORM\Id]
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) SpeedSession $session,
        #[ORM\Id]
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) RecordArea $area,
        /** In knots. Null: the distance wasn't covered inside the area. */
        #[ORM\Column(name: 'best_100m', nullable: true)]
        public private(set) ?float $best100m,
        #[ORM\Column(name: 'best_500m', nullable: true)]
        public private(set) ?float $best500m,
        #[ORM\Column(name: 'best_1000m', nullable: true)]
        public private(set) ?float $best1000m,
        #[ORM\Column(name: 'best_1nm', nullable: true)]
        public private(set) ?float $best1nm,
    ) {}
}
