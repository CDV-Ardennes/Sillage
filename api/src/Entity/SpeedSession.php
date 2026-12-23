<?php

declare(strict_types=1);

namespace App\Entity;

use App\Doctrine\GeoJsonLineStringType;
use App\Repository\SpeedSessionRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

/**
 * A speed session sent by the phone of a sailor (ADR 0020), measured by it or imported from a file (ADR 0027). Once it is
 * saved, only its place in the rankings can change (ADR 0023), until the sailor deletes it (ADR 0020).
 */
#[ORM\Entity(repositoryClass: SpeedSessionRepository::class)]
class SpeedSession
{
    /** The positions of the points, null when there is only one: a line needs two. */
    #[ORM\Column(type: GeoJsonLineStringType::NAME, nullable: true)]
    public private(set) ?array $track;

    /** False: the sailor took the session out of the rankings. */
    #[ORM\Column(options: ['default' => true])]
    public bool $ranked = true;

    // @mago-expect lint:excessive-parameter-list - One parameter per column: a session is written once, as a whole.
    public function __construct(
        /** Made by the phone, so that a session sent twice is saved once. */
        #[ORM\Id]
        #[ORM\Column(type: 'uuid')]
        public private(set) Uuid $id,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) User $user,
        #[ORM\Column(length: 32)]
        public private(set) BoatType $boatType,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $startedAt,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $endedAt,
        /** Best average speeds in knots, computed by the phone (ADR 0007). Null: the distance wasn't covered. */
        #[ORM\Column(name: 'best_100m', nullable: true)]
        public private(set) ?float $best100m,
        #[ORM\Column(name: 'best_500m', nullable: true)]
        public private(set) ?float $best500m,
        #[ORM\Column(name: 'best_1000m', nullable: true)]
        public private(set) ?float $best1000m,
        #[ORM\Column(name: 'best_1nm', nullable: true)]
        public private(set) ?float $best1nm,
        /** @var list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> */
        #[ORM\Column(type: Types::JSONB)]
        public private(set) array $fixes,
        #[ORM\Column(length: 16, options: ['default' => 'phone'])]
        public private(set) SessionSource $source = SessionSource::Phone,
    ) {
        $this->track = \count($fixes) < 2
            ? null
            : [
                'type' => 'LineString',
                'coordinates' => array_map(static fn(array $fix): array => [
                    $fix['longitude'],
                    $fix['latitude'],
                ], $fixes),
            ];
    }
}
