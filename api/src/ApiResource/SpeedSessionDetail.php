<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Doctrine\Orm\State\Options;
use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use App\Entity\BoatType;
use App\Entity\SessionSource;
use App\Entity\SpeedSession;
use App\Validator\Fixes;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** One session of the sailor who sends the request, with its points. 404 for the session of another sailor. */
#[ApiResource(
    shortName: 'SpeedSession',
    operations: [
        new Get(uriTemplate: '/speed_sessions/{id}', normalizationContext: ['skip_null_values' => false]),
    ],
    stateOptions: new Options(entityClass: SpeedSession::class),
)]
#[Map(source: SpeedSession::class)]
final readonly class SpeedSessionDetail
{
    /**
     * @param list<array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}> $fixes
     */
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        public Uuid $id,
        public BoatType $boatType,
        public \DateTimeImmutable $startedAt,
        public \DateTimeImmutable $endedAt,
        public ?float $best100m,
        public ?float $best500m,
        public ?float $best1000m,
        public ?float $best1nm,
        public bool $ranked,
        public SessionSource $source,
        #[ApiProperty(openapiContext: Fixes::SCHEMA, jsonSchemaContext: Fixes::SCHEMA)]
        public array $fixes,
    ) {}
}
