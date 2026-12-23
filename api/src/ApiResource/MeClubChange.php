<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Put;
use App\State\JoinClubProcessor;
use Symfony\Component\Validator\Constraints as Assert;

/** The sailor joins a club, which replaces their former one (ADR 0029). 422 for an unknown club. */
#[ApiResource(shortName: 'Me', operations: [
    new Put(
        uriTemplate: '/me/club',
        output: MeDetail::class,
        normalizationContext: ['skip_null_values' => false],
        // The processor finds the profile, and returns the output DTO.
        read: false,
        processor: JoinClubProcessor::class,
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class MeClubChange
{
    public function __construct(
        #[ApiProperty(description: 'Identifier of the club.', schema: ['type' => 'string', 'format' => 'uuid'])]
        #[Assert\NotBlank]
        #[Assert\Uuid]
        public string $club,
    ) {}
}
