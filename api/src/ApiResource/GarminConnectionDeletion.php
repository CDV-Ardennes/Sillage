<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use App\State\DeleteGarminConnectionProcessor;

/**
 * Disconnects the sailor from Garmin, and deletes the activities that aren't imported. The sessions stay. 503 when Garmin
 * doesn't answer: nothing is deleted.
 */
#[ApiResource(shortName: 'GarminConnection', operations: [
    new Delete(uriTemplate: '/garmin/connection', read: false, processor: DeleteGarminConnectionProcessor::class),
])]
final readonly class GarminConnectionDeletion {}
