<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Doctrine\Orm\State\Options;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use App\Entity\RecordArea;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** One area. */
#[ApiResource(
    shortName: 'RecordArea',
    operations: [new Get(uriTemplate: '/record_areas/{id}')],
    stateOptions: new Options(entityClass: RecordArea::class),
)]
#[Map(source: RecordArea::class)]
final readonly class RecordAreaDetail
{
    /** @param array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $polygon GeoJSON polygon, longitude first */
    public function __construct(
        public Uuid $id,
        public string $name,
        public array $polygon,
    ) {}
}
