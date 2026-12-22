<?php

declare(strict_types=1);

namespace App\Entity;

use App\Doctrine\GeoJsonPolygonType;
use App\Repository\RecordAreaRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;

/** An area on the water inside which the runs are ranked. */
#[ORM\Entity(repositoryClass: RecordAreaRepository::class)]
class RecordArea
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    public private(set) Uuid $id;

    #[ORM\Column(length: 255)]
    public private(set) string $name;

    /** @var array{type: 'Polygon', coordinates: list<list<array{float, float}>>} GeoJSON polygon, longitude first */
    #[ORM\Column(type: GeoJsonPolygonType::NAME)]
    public private(set) array $polygon;

    /** @param array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $polygon */
    public function __construct(string $name, array $polygon)
    {
        $this->id = new UuidV7();
        $this->name = $name;
        $this->polygon = $polygon;
    }
}
