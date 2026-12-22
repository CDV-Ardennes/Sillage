<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\Entity\GarminActivity;
use App\Repository\GarminActivityRepository;
use Symfony\Component\Uid\Uuid;

/**
 * An activity of the sailor who sends the request. The one of another sailor doesn't exist for them.
 *
 * @implements ProviderInterface<GarminActivity>
 */
final readonly class GarminActivityProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private GarminActivityRepository $activities,
    ) {}

    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): ?GarminActivity
    {
        return ($uriVariables['id'] ?? null) instanceof Uuid
            ? $this->activities->findOneOf($this->currentUser->get(), $uriVariables['id'])
            : null;
    }
}
