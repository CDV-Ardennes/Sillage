<?php

declare(strict_types=1);

namespace App\Entity;

use App\Doctrine\GeoJsonPointType;
use App\Repository\ClubRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;
use Symfony\Component\Validator\Constraints as Assert;

/** A sailing club, which the sailors join freely (ADR 0029). */
#[ORM\Entity(repositoryClass: ClubRepository::class)]
class Club
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    public private(set) Uuid $id;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank]
    #[Assert\Length(max: 255)]
    public private(set) string $name;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank]
    #[Assert\Length(max: 255)]
    public private(set) string $town;

    /** @var array{type: 'Point', coordinates: array{float, float}|array{}} GeoJSON point, longitude first */
    #[ORM\Column(type: GeoJsonPointType::NAME)]
    public private(set) array $location;

    /** The image is only read when its content is needed: the identifier is in the table of the club. */
    #[ORM\OneToOne(cascade: ['persist'], orphanRemoval: true)]
    public private(set) ?ClubLogo $logo = null;

    /** @param array{type: 'Point', coordinates: array{float, float}|array{}} $location empty in the form of a new club only */
    public function __construct(string $name, string $town, array $location)
    {
        $this->id = new UuidV7();
        $this->name = $name;
        $this->town = $town;
        $this->location = $location;
    }

    public function rename(string $name): void
    {
        $this->name = $name;
    }

    public function changeTown(string $town): void
    {
        $this->town = $town;
    }

    /** @param array{type: 'Point', coordinates: array{float, float}} $location */
    public function move(array $location): void
    {
        $this->location = $location;
    }

    public function changeLogo(?ClubLogo $logo): void
    {
        $this->logo = $logo;
    }
}
