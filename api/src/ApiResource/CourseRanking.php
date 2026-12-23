<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\QueryParameter;
use App\Entity\BoatType;
use App\State\CourseRankingProvider;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * The best time of each sailor on one course, for one boat type (ADR 0025), among all the sailors or the members of one
 * club (ADR 0029). 404 for an unknown course or club, or when the person has no profile.
 */
#[ApiResource(shortName: 'CourseRanking', operations: [
    new Get(
        uriTemplate: '/course_rankings',
        parameters: [
            'course' => new QueryParameter(
                description: 'Identifier of a course.',
                required: true,
                schema: ['type' => 'string', 'format' => 'uuid'],
                constraints: [new Assert\NotBlank(), new Assert\Uuid()],
            ),
            'boatType' => new QueryParameter(
                description: 'Boat type. "other" has no ranking.',
                required: true,
                schema: ['type' => 'string', 'enum' => BoatType::RANKED],
            ),
            'club' => new QueryParameter(
                description: 'Identifier of a club: only its members are ranked, from rank 1.',
                schema: ['type' => 'string', 'format' => 'uuid'],
                constraints: [new Assert\NotBlank(allowNull: true), new Assert\Uuid()],
            ),
        ],
        normalizationContext: ['skip_null_values' => false],
        provider: CourseRankingProvider::class,
    ),
])]
final readonly class CourseRanking
{
    /** @param list<CourseRankingEntry> $entries */
    public function __construct(
        #[ApiProperty(description: 'The first 100 sailors.', genId: false)]
        public array $entries,
        #[ApiProperty(
            description: 'The sailor who sends the request, also when they are in the entries. Null without a time.',
            genId: false,
        )]
        public ?CourseRankingEntry $me,
    ) {}
}
