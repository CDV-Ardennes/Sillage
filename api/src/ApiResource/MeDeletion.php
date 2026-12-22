<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use App\State\DeleteMeProcessor;

/** Deletes the profile and all its data. The Coupée account stays. 503 when Garmin doesn't answer (ADR 0028). */
#[ApiResource(shortName: 'Me', operations: [
    // The processor finds the profile.
    new Delete(uriTemplate: '/me', read: false, processor: DeleteMeProcessor::class),
])]
final readonly class MeDeletion {}
