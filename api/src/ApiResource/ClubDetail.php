<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use App\State\ClubProvider;
use Symfony\Component\Uid\Uuid;

/** One club. Its members aren't listed: only the rankings name those who have a result (ADR 0029). */
#[ApiResource(shortName: 'Club', operations: [
    new Get(
        uriTemplate: '/clubs/{id}',
        normalizationContext: ['skip_null_values' => false],
        provider: ClubProvider::class,
    ),
])]
final readonly class ClubDetail
{
    /** @param array{type: 'Point', coordinates: array{float, float}} $location GeoJSON point, longitude first */
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        public Uuid $id,
        public string $name,
        public string $town,
        public array $location,
        #[ApiProperty(description: 'Path of the image on this server, which needs no token. It changes with the logo.')]
        public ?string $logo,
        #[ApiProperty(description: 'Number of members.')]
        public int $members,
    ) {}
}
