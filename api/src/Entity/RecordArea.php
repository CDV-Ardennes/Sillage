<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use App\Doctrine\GeoJsonPolygonType;
use App\Repository\RecordAreaRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;

/** An area on the water inside which the runs are ranked. */
#[ORM\Entity(repositoryClass: RecordAreaRepository::class)]
#[ApiResource(
    operations: [
        // The map shows every area.
        new GetCollection(paginationEnabled: false, order: ['name' => 'ASC']),
        new Get(),
    ],
    normalizationContext: ['groups' => ['record_area:read']],
)]
class RecordArea
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    #[Groups(['record_area:read'])]
    public private(set) Uuid $id;

    #[ORM\Column(length: 255)]
    #[Groups(['record_area:read'])]
    public private(set) string $name;

    /** @var array{type: 'Polygon', coordinates: list<list<array{float, float}>>} GeoJSON polygon, longitude first */
    #[ORM\Column(type: GeoJsonPolygonType::NAME)]
    #[Groups(['record_area:read'])]
    public private(set) array $polygon;

    /** @param array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $polygon */
    public function __construct(string $name, array $polygon)
    {
        $this->id = new UuidV7();
        $this->name = $name;
        $this->polygon = $polygon;
    }
}
