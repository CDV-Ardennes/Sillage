<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\ApiResource\GarminActivityListItem;
use App\Repository\GarminActivityRepository;

/** @implements ProviderInterface<GarminActivityListItem> */
final readonly class GarminActivityCollectionProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private GarminActivityRepository $activities,
    ) {}

    /** @return list<GarminActivityListItem> */
    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): array
    {
        return $this->activities->findItemsOf($this->currentUser->get());
    }
}
