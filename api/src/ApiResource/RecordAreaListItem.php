<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Doctrine\Orm\State\Options;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use App\Entity\RecordArea;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** An area in the collection, with what the map needs to draw it. */
#[ApiResource(
    shortName: 'RecordArea',
    operations: [
        new GetCollection(
            uriTemplate: '/record_areas',
            itemUriTemplate: '/record_areas/{id}',
            // The map shows every area.
            paginationEnabled: false,
            order: ['name' => 'ASC'],
        ),
    ],
    stateOptions: new Options(entityClass: RecordArea::class),
)]
#[Map(source: RecordArea::class)]
final readonly class RecordAreaListItem
{
    /** @param array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $polygon GeoJSON polygon, longitude first */
    public function __construct(
        public Uuid $id,
        public string $name,
        public array $polygon,
    ) {}
}
