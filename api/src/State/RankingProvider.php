<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ParameterNotFound;
use ApiPlatform\State\ProviderInterface;
use App\ApiResource\Ranking;
use App\Entity\BoatType;
use App\Repository\ClubRepository;
use App\Repository\RankingRepository;
use App\Repository\RecordAreaRepository;
use App\Speed\ReferenceDistance;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Uid\Uuid;

/** @implements ProviderInterface<Ranking> */
final readonly class RankingProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private RecordAreaRepository $areas,
        private ClubRepository $clubs,
        private RankingRepository $rankings,
    ) {}

    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): Ranking
    {
        // The parameters are validated before the provider runs.
        $parameters = $operation->getParameters();
        /** @var string $boatType */
        $boatType = $parameters?->get('boatType')?->getValue();
        /** @var int $distance */
        $distance = $parameters?->get('distance')?->getValue();
        /** @var string|ParameterNotFound|null $area */
        $area = $parameters?->get('area')?->getValue();
        $areaId = \is_string($area) ? Uuid::fromString($area) : null;
        if (null !== $areaId && null === $this->areas->find($areaId)) {
            throw new NotFoundHttpException('Not Found');
        }

        /** @var string|ParameterNotFound|null $club */
        $club = $parameters?->get('club')?->getValue();
        $clubId = \is_string($club) ? Uuid::fromString($club) : null;
        if (null !== $clubId && null === $this->clubs->find($clubId)) {
            throw new NotFoundHttpException('Not Found');
        }

        return $this->rankings->read(
            BoatType::from($boatType),
            ReferenceDistance::from($distance),
            $areaId,
            $clubId,
            $this->currentUser->get()->id,
        );
    }
}
