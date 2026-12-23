<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Doctrine\Orm\State\Options;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use App\Entity\Club;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** A club in the collection, with what the search and the map need. */
#[ApiResource(
    shortName: 'Club',
    operations: [
        new GetCollection(
            uriTemplate: '/clubs',
            itemUriTemplate: '/clubs/{id}',
            // The map shows every club, and the phone searches in the whole list.
            paginationEnabled: false,
            order: ['name' => 'ASC'],
        ),
    ],
    stateOptions: new Options(entityClass: Club::class),
)]
#[Map(source: Club::class)]
final readonly class ClubListItem
{
    /** @param array{type: 'Point', coordinates: array{float, float}} $location GeoJSON point, longitude first */
    public function __construct(
        public Uuid $id,
        public string $name,
        public string $town,
        public array $location,
    ) {}
}
