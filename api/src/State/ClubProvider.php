<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\ApiResource\ClubDetail;
use App\Repository\ClubRepository;
use App\Repository\UserRepository;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/** @implements ProviderInterface<ClubDetail> */
final readonly class ClubProvider implements ProviderInterface
{
    public function __construct(
        private ClubRepository $clubs,
        private UserRepository $users,
        private UrlGeneratorInterface $urls,
    ) {}

    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): ?ClubDetail
    {
        $club = $this->clubs->find($uriVariables['id'] ?? null);
        if (null === $club) {
            return null;
        }

        /** @var array{type: 'Point', coordinates: array{float, float}} $location a saved club always has its point */
        $location = $club->location;

        return new ClubDetail(
            $club->id,
            $club->name,
            $club->town,
            $location,
            null === $club->logo ? null : $this->urls->generate('logo', ['id' => $club->logo->id->toRfc4122()]),
            $this->users->countMembersOf($club),
        );
    }
}
