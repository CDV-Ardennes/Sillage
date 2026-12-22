<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use App\Garmin\Sport;
use App\State\GarminActivityCollectionProvider;
use Symfony\Component\Uid\Uuid;

/** An activity of the sailor that isn't imported (ADR 0028), without its points. The ignored ones are there too. */
#[ApiResource(shortName: 'GarminActivity', operations: [
    new GetCollection(
        uriTemplate: '/garmin/activities',
        itemUriTemplate: '/garmin/activities/{id}',
        // The app counts them, and they stay 90 days at most.
        paginationEnabled: false,
        normalizationContext: ['skip_null_values' => false],
        provider: GarminActivityCollectionProvider::class,
    ),
])]
final readonly class GarminActivityListItem
{
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        #[ApiProperty(description: 'Also the id of the session to send once the activity is imported.')]
        public Uuid $id,
        public Sport $sport,
        #[ApiProperty(description: 'The model of the watch, null when Garmin does not give it.')]
        public ?string $device,
        #[ApiProperty(description: 'In meters, null when Garmin does not give it.')]
        public ?float $distance,
        public \DateTimeImmutable $startedAt,
        public \DateTimeImmutable $endedAt,
        public bool $ignored,
    ) {}
}
