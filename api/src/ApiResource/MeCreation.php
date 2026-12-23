<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Post;
use App\State\CreateMeProcessor;
use App\Validator\Nickname;

use function Symfony\Component\String\u;

/** The first login: the profile is created with its nickname. 409 when the person already has a profile. */
#[ApiResource(shortName: 'Me', operations: [
    new Post(
        uriTemplate: '/me',
        output: MeDetail::class,
        normalizationContext: ['skip_null_values' => false],
        processor: CreateMeProcessor::class,
        // The processor returns the output DTO.
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class MeCreation
{
    #[Nickname]
    public string $nickname;

    public function __construct(string $nickname)
    {
        // u() also gives the same bytes to the two Unicode forms of an accented letter.
        $this->nickname = u($nickname)->trim()->toString();
    }
}
