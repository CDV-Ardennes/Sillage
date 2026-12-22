<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Patch;
use App\State\ChangeGarminActivityIgnoredProcessor;

/** Ignores an activity, or brings it back. 404 for the one of another sailor. */
#[ApiResource(shortName: 'GarminActivity', operations: [
    new Patch(
        uriTemplate: '/garmin/activities/{id}',
        uriVariables: ['id' => new Link(fromClass: GarminActivityDetail::class, identifiers: ['id'])],
        output: GarminActivityListItem::class,
        normalizationContext: ['skip_null_values' => false],
        // The processor finds the activity, and returns the output DTO.
        read: false,
        processor: ChangeGarminActivityIgnoredProcessor::class,
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class GarminActivityIgnoredChange
{
    public function __construct(
        #[ApiProperty(description: 'True: the app stops offering the activity.')]
        public bool $ignored,
    ) {}
}
