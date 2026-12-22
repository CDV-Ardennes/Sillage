<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Put;
use App\State\FinishGarminLoginProcessor;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Finishes the login with what Garmin gave to the browser. Only the sailor who started the login can: 400 for another
 * one, and for a state that is too old or already used. 409 when the Garmin account is the one of another sailor.
 */
#[ApiResource(shortName: 'GarminConnection', operations: [
    new Put(
        uriTemplate: '/garmin/connection',
        output: GarminConnectionDetail::class,
        // The processor returns the output DTO.
        read: false,
        processor: FinishGarminLoginProcessor::class,
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class GarminLoginEnd
{
    public function __construct(
        #[\SensitiveParameter]
        #[Assert\NotBlank]
        #[Assert\Length(max: 5000)]
        public string $code,
        #[Assert\NotBlank]
        #[Assert\Length(max: 255)]
        public string $state,
    ) {}
}
