<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Patch;
use App\State\ChangeSpeedSessionRankedProcessor;

/**
 * Takes a session of the sailor out of the rankings, or puts it back. It is the only thing that can change in a session
 * (ADR 0023). 404 for the session of another sailor.
 */
#[ApiResource(shortName: 'SpeedSession', operations: [
    new Patch(
        uriTemplate: '/speed_sessions/{id}',
        uriVariables: ['id' => new Link(fromClass: SpeedSessionDetail::class, identifiers: ['id'])],
        output: SpeedSessionListItem::class,
        normalizationContext: ['skip_null_values' => false],
        // The processor finds the session, and returns the output DTO.
        read: false,
        processor: ChangeSpeedSessionRankedProcessor::class,
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class SpeedSessionRankedChange
{
    public function __construct(
        #[ApiProperty(description: 'False takes the session out of the rankings.')]
        public bool $ranked,
    ) {}
}
