<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\PushDeviceRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

/**
 * A phone that the sailor wants to notify of their new activities of Garmin (ADR 0033). The repository writes it, and the
 * API never sends the token.
 */
#[ORM\Entity(repositoryClass: PushDeviceRepository::class)]
#[ORM\UniqueConstraint(name: 'uniq_push_device_token', columns: ['token'])]
class PushDevice
{
    public function __construct(
        /** Made by the phone each time the sailor asks for the notifications. */
        #[ORM\Id]
        #[ORM\Column(type: 'uuid')]
        public private(set) Uuid $id,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) User $user,
        /** The address of the phone at Expo. */
        #[\SensitiveParameter]
        #[ORM\Column(length: 255)]
        public private(set) string $token,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $createdAt,
        /** The last notification sent, until the API has read what became of it. */
        #[ORM\Column(length: 64, nullable: true)]
        public private(set) ?string $ticketId = null,
    ) {}
}
