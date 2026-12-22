<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Put;
use App\Entity\BoatType;
use App\Entity\SessionSource;
use App\State\UploadSpeedSessionProcessor;
use App\Validator\Fixes;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * A finished session sent by the phone, under the UUID that the phone gave it. Sending it again changes nothing, and
 * gets the same answer, 200 included. 404 when the UUID belongs to another sailor, or when the person has no profile.
 */
#[ApiResource(shortName: 'SpeedSession', operations: [
    new Put(
        uriTemplate: '/speed_sessions/{id}',
        uriVariables: ['id' => new Link(fromClass: SpeedSessionDetail::class, identifiers: ['id'])],
        // Without the points: the phone has them.
        output: SpeedSessionListItem::class,
        normalizationContext: ['skip_null_values' => false],
        // The processor finds the session, and returns the output DTO.
        read: false,
        processor: UploadSpeedSessionProcessor::class,
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class SpeedSessionUpload
{
    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes
     */
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        public BoatType $boatType,
        public \DateTimeImmutable $startedAt,
        #[Assert\GreaterThan(propertyPath: 'startedAt', message: 'The session must end after its start.')]
        public \DateTimeImmutable $endedAt,
        #[ApiProperty(
            description: 'The points kept by the filter of the app, in time order.',
            openapiContext: Fixes::SCHEMA,
            jsonSchemaContext: Fixes::SCHEMA,
        )]
        #[Assert\Count(min: 1, max: Fixes::MAX_COUNT)]
        #[Fixes]
        public array $fixes,
        #[ApiProperty(description: 'Best average speed over 100 m, in knots. Null when the distance was not covered.')]
        #[Assert\Positive]
        public ?float $best100m = null,
        #[Assert\Positive]
        public ?float $best500m = null,
        #[Assert\Positive]
        public ?float $best1000m = null,
        #[Assert\Positive]
        public ?float $best1nm = null,
        #[ApiProperty(description: 'Where the points come from. The apps installed before the import don\'t send it.')]
        public SessionSource $source = SessionSource::Phone,
    ) {}
}
