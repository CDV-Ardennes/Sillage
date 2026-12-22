<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use App\Entity\GarminActivity;
use App\Garmin\Sport;
use App\State\GarminActivityProvider;
use App\Validator\Fixes;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** One activity of the sailor, with its points as the watch recorded them. 404 for the one of another sailor. */
#[ApiResource(shortName: 'GarminActivity', operations: [
    new Get(
        uriTemplate: '/garmin/activities/{id}',
        normalizationContext: ['skip_null_values' => false],
        provider: GarminActivityProvider::class,
    ),
])]
#[Map(source: GarminActivity::class)]
final readonly class GarminActivityDetail
{
    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: null}> $fixes
     */
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        public Uuid $id,
        public Sport $sport,
        public ?string $device,
        public ?float $distance,
        public \DateTimeImmutable $startedAt,
        public \DateTimeImmutable $endedAt,
        public bool $ignored,
        #[ApiProperty(openapiContext: Fixes::SCHEMA, jsonSchemaContext: Fixes::SCHEMA)]
        public array $fixes,
    ) {}
}
