<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Patch;
use App\State\RenameMeProcessor;
use App\Validator\Nickname;

use function Symfony\Component\String\u;

/** A new nickname. The former one becomes free. */
#[ApiResource(shortName: 'Me', operations: [
    new Patch(
        uriTemplate: '/me',
        output: MeDetail::class,
        normalizationContext: ['skip_null_values' => false],
        // The processor finds the profile, and returns the output DTO.
        read: false,
        processor: RenameMeProcessor::class,
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class MeNicknameChange
{
    #[Nickname]
    public string $nickname;

    public function __construct(string $nickname)
    {
        // u() also gives the same bytes to the two Unicode forms of an accented letter.
        $this->nickname = u($nickname)->trim()->toString();
    }
}
