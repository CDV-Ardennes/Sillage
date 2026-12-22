<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Post;
use App\State\StartGarminLoginProcessor;

/** Starts the login at Garmin. 409 when the sailor is already connected. */
#[ApiResource(shortName: 'GarminConnection', operations: [
    new Post(
        uriTemplate: '/garmin/connection',
        status: 200,
        // The request has no body.
        deserialize: false,
        validate: false,
        processor: StartGarminLoginProcessor::class,
        map: false,
    ),
])]
final readonly class GarminLogin
{
    public function __construct(
        #[ApiProperty(description: 'The page of Garmin to open in the browser. It works for 10 minutes.')]
        public string $url,
    ) {}
}
