<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\Entity\User;

/** @implements ProviderInterface<User> */
final readonly class MeProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
    ) {}

    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): User
    {
        return $this->currentUser->get();
    }
}
