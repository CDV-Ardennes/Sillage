<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use App\State\LeaveClubProcessor;

/** The sailor leaves their club. Their sessions stay. It isn't an error without a club. */
#[ApiResource(shortName: 'Me', operations: [
    new Delete(uriTemplate: '/me/club', read: false, processor: LeaveClubProcessor::class),
])]
final readonly class MeClubDeletion {}
