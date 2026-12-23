<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\QueryParameter;
use App\Entity\BoatType;
use App\Speed\ReferenceDistance;
use App\State\RankingProvider;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * The best speed of each sailor for one boat type and one distance, everywhere or in one record area (ADR 0023),
 * among all the sailors or the members of one club (ADR 0029). 404 for an unknown area or club, or when the person has
 * no profile.
 */
#[ApiResource(shortName: 'Ranking', operations: [
    new Get(
        uriTemplate: '/rankings',
        parameters: [
            'boatType' => new QueryParameter(
                description: 'Boat type. "other" has no ranking.',
                required: true,
                schema: ['type' => 'string', 'enum' => BoatType::RANKED],
            ),
            'distance' => new QueryParameter(
                description: 'Reference distance, in meters.',
                required: true,
                schema: ['type' => 'integer', 'enum' => ReferenceDistance::METERS],
                castToNativeType: true,
            ),
            'area' => new QueryParameter(
                description: 'Identifier of a record area: only the stretches sailed inside it count.',
                schema: ['type' => 'string', 'format' => 'uuid'],
                // Without NotBlank, Uuid accepts an empty string.
                constraints: [new Assert\NotBlank(allowNull: true), new Assert\Uuid()],
            ),
            'club' => new QueryParameter(
                description: 'Identifier of a club: only its members are ranked, from rank 1.',
                schema: ['type' => 'string', 'format' => 'uuid'],
                constraints: [new Assert\NotBlank(allowNull: true), new Assert\Uuid()],
            ),
        ],
        normalizationContext: ['skip_null_values' => false],
        provider: RankingProvider::class,
    ),
])]
final readonly class Ranking
{
    /** @param list<RankingEntry> $entries */
    public function __construct(
        #[ApiProperty(description: 'The first 100 sailors.', genId: false)]
        public array $entries,
        #[ApiProperty(
            description: 'The sailor who sends the request, also when they are in the entries. Null without a speed.',
            genId: false,
        )]
        public ?RankingEntry $me,
    ) {}
}
