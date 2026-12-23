<?php

declare(strict_types=1);

namespace App\Entity;

use App\Garmin\Sport;
use App\Repository\GarminActivityRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

/**
 * An activity that Garmin sent, which the sailor can import or has ignored (ADR 0028). It is deleted when the API
 * receives the session made from it, or 90 days after its start. When the sailor deletes this session before it is sent,
 * the activity is ignored (ADR 0020).
 */
#[ORM\Entity(repositoryClass: GarminActivityRepository::class)]
#[ORM\Index(name: 'idx_garmin_activity_started_at', columns: ['started_at'])]
class GarminActivity
{
    // @mago-expect lint:excessive-parameter-list - One parameter per column: an activity is written once, as a whole.
    public function __construct(
        /** The id of the future session: always the same for a sailor and an activity of Garmin. */
        #[ORM\Id]
        #[ORM\Column(type: 'uuid')]
        public private(set) Uuid $id,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) User $user,
        #[ORM\Column(length: 32)]
        public private(set) Sport $sport,
        /** The model of the watch, as Garmin writes it. */
        #[ORM\Column(length: 100, nullable: true)]
        public private(set) ?string $device,
        /** In meters, as counted by the watch. */
        #[ORM\Column(nullable: true)]
        public private(set) ?float $distance,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $startedAt,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $endedAt,
        /** @var list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: null}> */
        #[ORM\Column(type: Types::JSONB)]
        public private(set) array $fixes,
        #[ORM\Column(options: ['default' => false])]
        public bool $ignored = false,
    ) {}
}
