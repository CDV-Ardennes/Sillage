<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Link;
use App\State\DeleteSpeedSessionProcessor;

/**
 * Deletes a session of the sailor with its points and its results, and ignores the activity of Garmin with the same id
 * (ADR 0020). 404 when there is neither, and for those of another sailor.
 */
#[ApiResource(shortName: 'SpeedSession', operations: [
    new Delete(
        uriTemplate: '/speed_sessions/{id}',
        uriVariables: ['id' => new Link(fromClass: SpeedSessionDetail::class, identifiers: ['id'])],
        read: false,
        processor: DeleteSpeedSessionProcessor::class,
    ),
])]
final readonly class SpeedSessionDeletion {}
