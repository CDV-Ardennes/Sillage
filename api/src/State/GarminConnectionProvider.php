<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\ApiResource\GarminConnectionDetail;
use App\Repository\GarminConnectionRepository;

/** @implements ProviderInterface<GarminConnectionDetail> */
final readonly class GarminConnectionProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private GarminConnectionRepository $connections,
    ) {}

    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): GarminConnectionDetail
    {
        return GarminConnectionDetail::of($this->connections->findOneByUser($this->currentUser->get()));
    }
}
