<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Doctrine\Orm\State\Options;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use App\Entity\BoatType;
use App\Entity\SessionSource;
use App\Entity\SpeedSession;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** A session of the sailor who sends the request, without its points. */
#[ApiResource(
    shortName: 'SpeedSession',
    operations: [
        new GetCollection(
            uriTemplate: '/speed_sessions',
            // The name of the Get operation. With its URI, API Platform takes the first class in alphabetical order that has
            // it: SpeedSessionDeletion.
            itemUriTemplate: '_api_/speed_sessions/{id}_get',
            order: ['startedAt' => 'DESC'],
            // OwnSpeedSessionsExtension reads the DTO from the database, without the entity.
            map: false,
            normalizationContext: ['skip_null_values' => false],
        ),
    ],
    stateOptions: new Options(entityClass: SpeedSession::class),
)]
#[Map(source: SpeedSession::class)]
final readonly class SpeedSessionListItem
{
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
    ) {}
}
