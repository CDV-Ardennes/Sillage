<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use App\Entity\GarminConnection;
use App\State\GarminConnectionProvider;

/** Tells if the sailor who sends the request is connected to Garmin (ADR 0028). Never contains their tokens. */
#[ApiResource(shortName: 'GarminConnection', operations: [
    new Get(uriTemplate: '/garmin/connection', provider: GarminConnectionProvider::class),
])]
final readonly class GarminConnectionDetail
{
    public function __construct(
        public bool $connected,
        #[ApiProperty(description: 'False: the sailor doesn\'t let Garmin send their activities.')]
        public bool $activitiesShared,
    ) {}

    public static function of(?GarminConnection $connection): self
    {
        return new self(null !== $connection, $connection->activitiesShared ?? false);
    }
}
