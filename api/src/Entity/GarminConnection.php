<?php

declare(strict_types=1);

namespace App\Entity;

use App\Garmin\Tokens;
use App\Repository\GarminConnectionRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

/** The Garmin account of a sailor (ADR 0028). Its tokens are encrypted, and the API never sends them. */
#[ORM\Entity(repositoryClass: GarminConnectionRepository::class)]
#[ORM\UniqueConstraint(name: 'uniq_garmin_connection_user', columns: ['user_id'])]
#[ORM\UniqueConstraint(name: 'uniq_garmin_connection_garmin_user', columns: ['garmin_user_id'])]
class GarminConnection
{
    // @mago-expect lint:excessive-parameter-list - One parameter per column: a connection is created as a whole.
    public function __construct(
        /** Chosen before the encryption of the tokens, which are tied to it. */
        #[ORM\Id]
        #[ORM\Column(type: 'uuid')]
        public private(set) Uuid $id,
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) User $user,
        /** The notifications of Garmin have it. It stays the same when the sailor connects again. */
        #[ORM\Column(length: 64)]
        public private(set) string $garminUserId,
        #[\SensitiveParameter]
        #[ORM\Column(type: Types::TEXT)]
        public private(set) string $accessToken,
        #[\SensitiveParameter]
        #[ORM\Column(type: Types::TEXT)]
        public private(set) string $refreshToken,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $accessTokenExpiresAt,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $refreshTokenExpiresAt,
        /** False: the sailor doesn't let Garmin send their activities. */
        #[ORM\Column]
        public bool $activitiesShared,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $connectedAt,
    ) {}

    /** The two tokens are already encrypted. Garmin gives a new refresh token with each access token. */
    public function renew(Tokens $encrypted): void
    {
        $this->accessToken = $encrypted->accessToken;
        $this->refreshToken = $encrypted->refreshToken;
        $this->accessTokenExpiresAt = $encrypted->accessTokenExpiresAt;
        $this->refreshTokenExpiresAt = $encrypted->refreshTokenExpiresAt;
    }
}
