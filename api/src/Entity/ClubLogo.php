<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\ClubLogoRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;

use function Symfony\Component\Clock\now;

/**
 * The image of a club (ADR 0029). It never changes: another image is another logo, with another identifier. Its public
 * address can then stay in the caches.
 */
#[ORM\Entity(repositoryClass: ClubLogoRepository::class)]
class ClubLogo
{
    /** SVG isn't accepted, because it can contain scripts. */
    public const array TYPES = ['image/png', 'image/jpeg', 'image/webp'];

    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    public private(set) Uuid $id;

    /** @var resource|string a stream once it is read from the database */
    #[ORM\Column(type: Types::BLOB)]
    private $image;

    #[ORM\Column(length: 16)]
    public private(set) string $type;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    public private(set) \DateTimeImmutable $createdAt;

    /** @param string $type one of TYPES */
    public function __construct(string $image, string $type)
    {
        $this->id = new UuidV7();
        $this->image = $image;
        $this->type = $type;
        $this->createdAt = now();
    }

    public function content(): string
    {
        return \is_string($this->image) ? $this->image : (string) stream_get_contents($this->image, offset: 0);
    }
}
